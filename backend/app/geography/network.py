"""Validated local road graph with direction, parallel edges and Haversine bounds."""

from dataclasses import dataclass
from functools import cached_property, lru_cache
from gzip import open as gzip_open
from math import asin, cos, floor, radians, sin, sqrt
from typing import Annotated, Literal

from pydantic import Field, StringConstraints, model_validator

from ..models import Input
from .registry import COVERAGE, DEFAULT_REGION, Region, pack_path

PACK_LIMIT = 190_000_000
BUCKET_DEGREES = 0.003
Longitude = Annotated[float, Field(strict=True, ge=-180, le=180)]
Latitude = Annotated[float, Field(strict=True, ge=-90, le=90)]
Position = tuple[Longitude, Latitude]
Node = Annotated[str, StringConstraints(pattern=r"^\d{1,20}$")]
EdgeId = Annotated[str, StringConstraints(pattern=r"^\d{1,20}:\d{1,20}:\d{1,5}$")]
Objective = Literal["distance", "time", "hazard"]
EARTH_RADIUS = 6_371_009
MAX_SPEED = 130 / 3.6
UNITS = {"distance": "m", "time": "s", "hazard": "s equivalent"}


def degrees_distance(a: Position, b: Position) -> float:
    """Great-circle distance in meters with longitude-first WGS84 coordinates."""
    x1, y1, x2, y2 = map(radians, (*a, *b))
    square = sin((y2 - y1) / 2) ** 2 + cos(y1) * cos(y2) * sin((x2 - x1) / 2) ** 2
    return 2 * EARTH_RADIUS * asin(min(1.0, sqrt(square)))


class Road(Input):
    id: EdgeId
    u: Node
    v: Node
    shape: list[Position] = Field(min_length=2, max_length=1200)
    length_m: float = Field(gt=0, le=30_000)
    speed_kph: float = Field(gt=0, le=130)
    highway: str = Field(max_length=40)
    name: str = Field(max_length=200)
    posted_speed: str = Field(max_length=200)
    corridor: Annotated[str, StringConstraints(pattern=r"^[a-f0-9]{16}$")]
    oneway: bool
    osm_ways: list[int] = Field(min_length=1, max_length=500)


class Facility(Input):
    id: Annotated[str, StringConstraints(pattern=r"^[nw]\d{1,20}$")]
    position: Position
    name: str = Field(max_length=200)
    address: str = Field(default="", max_length=300)
    kind: Literal["hospital", "clinic", "fire_station", "university"]


class Place(Input):
    name: str = Field(max_length=200)
    position: Position


class MapFeature(Input):
    id: str = Field(max_length=40)
    type: Literal["Feature"]
    geometry: dict
    properties: dict[str, str]

    @model_validator(mode="after")
    def validate_geometry(self):
        geometry_type = self.geometry.get("type")
        if geometry_type not in ("LineString", "Polygon"):
            raise ValueError("Invalid context geometry type.")
        coords = self.geometry.get("coordinates")
        if not isinstance(coords, list):
            raise ValueError("Invalid context geometry coordinates.")  # noqa: TRY004
        rings = [coords] if geometry_type == "LineString" else coords
        if len(rings) > 10:
            raise ValueError("Too many geometry rings.")
        for ring in rings:
            if not isinstance(ring, list) or not 2 <= len(ring) <= 2200:
                raise ValueError("Invalid context polygon or line length.")
            if geometry_type == "Polygon" and (len(ring) < 4 or ring[0] != ring[-1]):
                raise ValueError("Context polygon must be closed.")
            if any(
                not isinstance(point, list)
                or len(point) != 2
                or not isinstance(point[0], (int, float))
                or not -180 <= point[0] <= 180
                or not isinstance(point[1], (int, float))
                or not -90 <= point[1] <= 90
                for point in ring
            ):
                raise ValueError("Invalid context coordinate.")
        return self


class Extract(Input):
    metadata: dict
    nodes: dict[Node, Position] = Field(min_length=2, max_length=200_000)
    edges: list[Road] = Field(min_length=1, max_length=550_000)
    facilities: list[Facility] = Field(max_length=4_000)
    features: list[MapFeature] = Field(max_length=25_000)
    places: list[Place] = Field(max_length=4_000)

    @model_validator(mode="after")
    def validate_edges(self):
        ids = set()
        for edge in self.edges:
            if (
                edge.id in ids
                or self.nodes.get(edge.u) != edge.shape[0]
                or self.nodes.get(edge.v) != edge.shape[-1]
            ):
                raise ValueError("Road IDs must be unique and geometry must match its endpoints.")
            ids.add(edge.id)
        return self


@dataclass(frozen=True)
class Segment:
    road: Road
    meters: float
    seconds: float
    fraction: float = 1.0
    parent_id: str | None = None


class Dataset:
    def __init__(self, extract: Extract):
        self.extract = extract
        self.nodes = extract.nodes
        self.edges = {}
        self.adjacency = {node: [] for node in self.nodes}
        self.spatial = {}
        for node, position in self.nodes.items():
            key = tuple(floor(value / BUCKET_DEGREES) for value in position)
            self.spatial.setdefault(key, []).append(node)
        for road in extract.edges:
            # Preserve saved OSMnx length; repair only rounding below the geometric lower bound.
            meters = max(road.length_m, degrees_distance(self.nodes[road.u], self.nodes[road.v]))
            segment = Segment(road, meters, meters / (road.speed_kph / 3.6))
            self.edges[road.id] = segment
            self.adjacency[road.u].append(segment)
        self.facilities = {item.id: item for item in extract.facilities}

    @cached_property
    def road_locator(self):
        from .road_snap import RoadLocator

        return RoadLocator(self)

    def snap(self, point: Position, limit=175):
        x, y = point
        longitude = limit / (110_000 * max(0.01, cos(radians(y))))
        latitude = limit / 110_000
        steps_x = range(
            floor((x - longitude) / BUCKET_DEGREES), floor((x + longitude) / BUCKET_DEGREES) + 1
        )
        steps_y = range(
            floor((y - latitude) / BUCKET_DEGREES), floor((y + latitude) / BUCKET_DEGREES) + 1
        )
        best = min(
            (
                (degrees_distance(point, self.nodes[node]), node)
                for i in steps_x
                for j in steps_y
                for node in self.spatial.get((i, j), ())
            ),
            default=(float("inf"), ""),
        )
        meters, node = best
        if meters > limit:
            raise ValueError(f"No mapped road vertex within {limit} m of this position.")
        return node, round(meters, 1)

    def nodes_between(self, west, south, east, north):
        for x in range(floor(west / BUCKET_DEGREES), floor(east / BUCKET_DEGREES) + 1):
            for y in range(floor(south / BUCKET_DEGREES), floor(north / BUCKET_DEGREES) + 1):
                for node in self.spatial.get((x, y), ()):
                    lon, lat = self.nodes[node]
                    if west <= lon <= east and south <= lat <= north:
                        yield node

    def view(self, objective: Objective, closed=(), penalties=None, traffic=None, restricted=()):
        return RoadNetwork(
            self, objective, frozenset(closed), penalties or {}, traffic or {}, frozenset(restricted)
        )


def read_pack(path, region):
    """Validate compressed data with a cap on expanded bytes."""
    if path.stat().st_size > PACK_LIMIT:
        raise ValueError("The local map pack exceeds the size limit.")
    opener = gzip_open if path.suffix == ".gz" else open
    try:
        with opener(path, "rb") as source:
            body = source.read(PACK_LIMIT + 1)
    except (OSError, EOFError) as exc:
        raise ValueError("The routing pack is corrupt or truncated.") from exc
    if len(body) > PACK_LIMIT:
        raise ValueError("The expanded map pack exceeds the size limit.")
    extract = Extract.model_validate_json(body)
    bounds = COVERAGE[region][3]
    if (
        tuple(extract.metadata.get("bounds", ())) != bounds
        or extract.metadata.get("nodes") != len(extract.nodes)
        or extract.metadata.get("edges") != len(extract.edges)
        or extract.metadata.get("license") != "ODbL"
    ):
        raise ValueError("Map pack metadata does not match its expected coverage and counts.")
    w, s, e, n = bounds
    if any(
        not (w - 0.04 <= x <= e + 0.04 and s - 0.04 <= y <= n + 0.04) for x, y in extract.nodes.values()
    ):
        raise ValueError("Map pack contains nodes beyond its routing boundary buffer.")
    return extract


def dataset(region: Region = DEFAULT_REGION):
    path = pack_path(region)
    if not path.is_file():
        raise ValueError("No routing pack is installed for this region.")
    return cached_dataset(region, path, path.stat().st_mtime_ns)


@lru_cache(maxsize=2)
def cached_dataset(region, path, _version):
    return Dataset(read_pack(path, region))


class RoadNetwork:
    def __init__(self, data, objective, closed, penalties, traffic, restricted=()):
        self.data, self.objective, self.closed, self.penalties = data, objective, closed, penalties
        self.traffic = traffic
        self.restricted = restricted

    def contains(self, node):
        return node in self.data.nodes

    def passable(self, node):
        return self.contains(node)

    def price(self, edge):
        if self.objective == "distance":
            return edge.meters
        if self.objective == "time":
            return self.travel_time(edge)
        return self.travel_time(edge) + self.penalties.get(edge.road.corridor, 0) * edge.fraction

    def travel_time(self, edge):
        return edge.seconds * self.traffic.get(edge.road.corridor, 1)

    def allows(self, edge):
        return edge.road.corridor not in self.closed and edge.road.highway not in self.restricted

    def outgoing(self, source):
        for edge in self.data.adjacency[source]:
            if self.allows(edge):
                yield edge.road.v, edge.road.id, self.price(edge)

    def heuristic(self, source, target):
        direct = degrees_distance(self.data.nodes[source], self.data.nodes[target]) * getattr(
            self.data, "heuristic_scale", 1.0
        )
        return direct if self.objective == "distance" else direct / MAX_SPEED

    def describe(self, identifiers):
        segments = [self.data.edges[key] for key in identifiers]
        return {
            "edge_ids": identifiers,
            "objective": self.objective,
            "cost_unit": UNITS[self.objective],
            "distance_m": round(sum(edge.meters for edge in segments), 2),
            "travel_seconds": round(sum(self.travel_time(edge) for edge in segments), 2),
            "path_cost": round(sum(self.price(edge) for edge in segments), 6),
        }

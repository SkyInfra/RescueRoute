"""Validated local road graph with direction, parallel edges and Haversine bounds."""

from dataclasses import dataclass
from functools import lru_cache
from math import asin, cos, radians, sin, sqrt
from pathlib import Path
from typing import Annotated, Literal

from pydantic import Field, StringConstraints, model_validator

from ..models import Input

DATA = Path(__file__).resolve().parents[3] / "data/geography/islamabad.json"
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
    nodes: dict[Node, Position] = Field(min_length=2, max_length=22_000)
    edges: list[Road] = Field(min_length=1, max_length=56_000)
    facilities: list[Facility] = Field(max_length=500)
    features: list[MapFeature] = Field(max_length=25_000)
    places: list[Place] = Field(max_length=500)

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


class Dataset:
    def __init__(self, extract: Extract):
        self.extract = extract
        self.nodes = extract.nodes
        self.edges = {}
        self.adjacency = {node: [] for node in self.nodes}
        for road in extract.edges:
            # Preserve saved OSMnx length; repair only rounding below the geometric lower bound.
            meters = max(road.length_m, degrees_distance(self.nodes[road.u], self.nodes[road.v]))
            segment = Segment(road, meters, meters / (road.speed_kph / 3.6))
            self.edges[road.id] = segment
            self.adjacency[road.u].append(segment)
        self.facilities = {item.id: item for item in extract.facilities}

    def snap(self, point: Position, limit=175):
        node = min(self.nodes, key=lambda identifier: degrees_distance(point, self.nodes[identifier]))
        meters = degrees_distance(point, self.nodes[node])
        if meters > limit:
            raise ValueError(f"No mapped road vertex within {limit} m of this position.")
        return node, round(meters, 1)

    def view(self, objective: Objective, closed=(), penalties=None):
        return RoadNetwork(self, objective, frozenset(closed), penalties or {})


@lru_cache(maxsize=1)
def dataset():
    if DATA.stat().st_size > 35_000_000:
        raise ValueError("The local map extract exceeds the size limit.")
    return Dataset(Extract.model_validate_json(DATA.read_bytes()))


class RoadNetwork:
    def __init__(self, data, objective, closed, penalties):
        self.data, self.objective, self.closed, self.penalties = data, objective, closed, penalties

    def contains(self, node):
        return node in self.data.nodes

    def passable(self, node):
        return self.contains(node)

    def price(self, edge):
        if self.objective == "distance":
            return edge.meters
        if self.objective == "time":
            return edge.seconds
        return edge.seconds + self.penalties.get(edge.road.corridor, 0)

    def outgoing(self, source):
        for edge in self.data.adjacency[source]:
            if edge.road.corridor not in self.closed:
                yield edge.road.v, edge.road.id, self.price(edge)

    def heuristic(self, source, target):
        direct = degrees_distance(self.data.nodes[source], self.data.nodes[target])
        return direct if self.objective == "distance" else direct / MAX_SPEED

    def describe(self, identifiers):
        segments = [self.data.edges[key] for key in identifiers]
        return {
            "edge_ids": identifiers,
            "objective": self.objective,
            "cost_unit": UNITS[self.objective],
            "distance_m": round(sum(edge.meters for edge in segments), 2),
            "travel_seconds": round(sum(edge.seconds for edge in segments), 2),
            "path_cost": round(sum(self.price(edge) for edge in segments), 6),
        }

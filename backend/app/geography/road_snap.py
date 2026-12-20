"""Project emergency locations onto directed OSM roads without editing the map pack."""

from collections import ChainMap, defaultdict
from dataclasses import dataclass
from hashlib import blake2b
from itertools import pairwise
from math import cos, floor, radians

from ..algorithms.common import checkpoint
from .network import BUCKET_DEGREES, Position, RoadNetwork, Segment, degrees_distance

SNAP_LIMIT_M = 250
# Reuse a junction for sub-metre fragments introduced by coordinate rounding.
JUNCTION_TOLERANCE_M = 0.75


def buckets(low, high):
    return range(floor(low / BUCKET_DEGREES), floor(high / BUCKET_DEGREES) + 1)


@dataclass(frozen=True)
class RoadSnap:
    node: str
    position: Position
    distance_m: float
    edge: str
    part: int
    offset: float
    at_junction: bool

    def display(self):
        return {"node": self.node, "position": self.position, "distance_m": round(self.distance_m, 2)}


class RoadLocator:
    def __init__(self, data):
        self.data = data
        self.corridors = defaultdict(list)
        self.spatial = defaultdict(list)
        for segment in data.edges.values():
            self.corridors[segment.road.corridor].append(segment)
        for directions in self.corridors.values():
            checkpoint()
            road = directions[0].road
            for part, (a, b) in enumerate(pairwise(road.shape)):
                for x in buckets(min(a[0], b[0]), max(a[0], b[0])):
                    for y in buckets(min(a[1], b[1]), max(a[1], b[1])):
                        self.spatial[x, y].append((road.id, part))

    def project(self, point, closed=(), restrictions=((),), hint=None):
        lng, lat = point
        scale = max(0.01, cos(radians(lat)))
        dy = SNAP_LIMIT_M / 110_000
        candidates = {
            match
            for x in buckets(lng - dy / scale, lng + dy / scale)
            for y in buckets(lat - dy, lat + dy)
            for match in self.spatial.get((x, y), ())
        }
        hint_segment = self.data.edges.get(hint)
        hint_corridor = hint_segment.road.corridor if hint_segment else None
        best = None
        for key, part in candidates:
            road = self.data.edges[key].road
            if road.corridor in closed or not any(
                edge.road.highway not in denied
                for edge in self.corridors[road.corridor]
                for denied in restrictions
            ):
                continue
            a, b = road.shape[part : part + 2]
            dx, dy = (b[0] - a[0]) * scale, b[1] - a[1]
            length = dx * dx + dy * dy
            fraction = (
                min(1, max(0, ((lng - a[0]) * scale * dx + (lat - a[1]) * dy) / length)) if length else 0
            )
            projected = (a[0] + fraction * (b[0] - a[0]), a[1] + fraction * (b[1] - a[1]))
            distance = degrees_distance(point, projected)
            if distance > SNAP_LIMIT_M:
                continue
            # A visible road hit resolves only geometrically near-equal candidates.
            order = (round(distance, 1), road.corridor != hint_corridor, distance, key, part)
            if best is None or order < best[0]:
                best = order, road, part, projected
        if best is None:
            raise ValueError(
                "Choose a location within 250 m of an open, traversable road in this map pack."
            )
        _, road, part, position = best
        for node, endpoint in ((road.u, road.shape[0]), (road.v, road.shape[-1])):
            distance = degrees_distance(point, endpoint)
            if distance <= SNAP_LIMIT_M and degrees_distance(position, endpoint) <= JUNCTION_TOLERANCE_M:
                return RoadSnap(node, endpoint, distance, road.id, part, 0, True)
        offset = sum(degrees_distance(a, b) for a, b in pairwise(road.shape[: part + 1]))
        offset += degrees_distance(road.shape[part], position)
        # OSM node IDs use a separate numeric range. A stable ID lets a responder
        # leave from this same position when a later mission builds its own view.
        identity = f"{road.corridor}/{position[0]:.9f}/{position[1]:.9f}"
        digest = int.from_bytes(blake2b(identity.encode(), digest_size=8).digest())
        node = f"9{digest % 10**19:019}"
        return RoadSnap(node, position, degrees_distance(point, position), road.id, part, offset, False)


class RoutingOverlay:
    """Small mission-local changes to adjacency. The full pack stays shared and immutable."""

    def __init__(self, data, snaps):
        self.extract, self.facilities = data.extract, data.facilities
        self.anchors = {snap.node: snap for snap in snaps if snap and not snap.at_junction}
        self.added_nodes = {node: snap.position for node, snap in self.anchors.items()}
        self.added_edges = {}
        self.heuristic_scale = 1.0
        grouped = defaultdict(list)
        for snap in self.anchors.values():
            grouped[snap.edge].append(snap)
        removed = defaultdict(set)
        inserted = defaultdict(list)
        for key, anchors in grouped.items():
            road = data.edges[key].road
            total = sum(degrees_distance(a, b) for a, b in pairwise(road.shape))
            points = [
                (0, 0, road.u, road.shape[0]),
                *((snap.offset, snap.part, snap.node, snap.position) for snap in anchors),
                (total, len(road.shape) - 2, road.v, road.shape[-1]),
            ]
            points.sort()
            for parent in data.road_locator.corridors[road.corridor]:
                direction = parent.road
                removed[direction.u].add(direction.id)
                for left, right in pairwise(points):
                    a, start, u, origin = left
                    b, end, v, target = right
                    if b <= a:
                        continue
                    shape = [origin, *road.shape[start + 1 : end + 1], target]
                    if direction.shape != road.shape:
                        u, v, shape = v, u, shape[::-1]
                    edge_id = f"{u}:{v}:{direction.id.rsplit(':', 1)[-1]}"
                    fraction = (b - a) / total
                    piece = direction.model_copy(update={"id": edge_id, "u": u, "v": v, "shape": shape})
                    segment = Segment(
                        piece,
                        parent.meters * fraction,
                        parent.seconds * fraction,
                        fraction,
                        direction.id,
                    )
                    direct = degrees_distance(shape[0], shape[-1])
                    if direct:
                        self.heuristic_scale = min(self.heuristic_scale, segment.meters / direct)
                    self.added_edges[edge_id] = segment
                    inserted[u].append(segment)
        changed = {
            node: [
                *(edge for edge in data.adjacency.get(node, ()) if edge.road.id not in removed[node]),
                *inserted[node],
            ]
            for node in set(removed) | set(inserted) | self.anchors.keys()
        }
        self.nodes = ChainMap(self.added_nodes, data.nodes)
        self.edges = ChainMap(self.added_edges, data.edges)
        self.adjacency = ChainMap(changed, data.adjacency)

    def view(self, objective, closed=(), penalties=None, traffic=None, restricted=()):
        return RoadNetwork(
            self, objective, frozenset(closed), penalties or {}, traffic or {}, frozenset(restricted)
        )

    def geometry(self):
        return {
            "nodes": self.added_nodes,
            "roads": {
                key: segment.road.model_dump()
                | {
                    "length_m": round(segment.meters, 2),
                    "travel_seconds": round(segment.seconds, 2),
                }
                for key, segment in self.added_edges.items()
            },
        }


def with_snaps(data, snaps):
    interior = [snap for snap in snaps if isinstance(snap, RoadSnap) and not snap.at_junction]
    return RoutingOverlay(data, interior) if interior else data

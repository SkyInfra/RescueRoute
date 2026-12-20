"""Offline indexed place search and routed hospital comparison."""

from functools import lru_cache
from heapq import heappop, heappush

from ..algorithms.common import checkpoint
from .network import dataset, degrees_distance
from .scenario import facility_access


@lru_cache(maxsize=2)
def index(region):
    data = dataset(region)
    entries = [
        {"name": item.name, "kind": item.kind, "position": item.position, "facility": item.id}
        for item in data.facilities.values()
        if item.name
    ]
    entries.extend(
        {"name": item.name, "kind": "place", "position": item.position} for item in data.extract.places
    )
    seen = set()
    for segment in data.edges.values():
        road = segment.road
        name = road.name.casefold()
        if name and name not in seen:
            entries.append(
                {
                    "name": road.name,
                    "kind": "road",
                    "position": road.shape[len(road.shape) // 2],
                    "node": road.u,
                    "edge": road.id,
                }
            )
            seen.add(name)
    return tuple((item["name"].casefold(), item) for item in entries)


def find(region, query):
    terms = query.casefold().split()
    matches = [(name, item) for name, item in index(region) if all(term in name for term in terms)]
    matches.sort(key=lambda pair: (not pair[0].startswith(terms[0]), len(pair[0]), pair[0]))
    return [item for _, item in matches[:16]]


def costs(graph, start, targets, limit=None):
    """Settle nearby hospitals in one uniform-cost traversal of the directed graph."""
    pending = set(targets)
    best = {start: 0.0}
    distances = {}
    queue = [(0.0, start)]
    while queue and pending:
        checkpoint()
        cost, node = heappop(queue)
        if cost != best[node]:
            continue
        if node in pending:
            distances[node] = cost
            pending.remove(node)
            if limit is not None and len(distances) == limit:
                break
        for other, _, step in graph.outgoing(node):
            candidate = cost + step
            if candidate < best.get(other, float("inf")):
                best[other] = candidate
                heappush(queue, (candidate, other))
    return distances


def hospitals(scenario, origin):
    data = dataset(scenario.region)
    if origin not in data.nodes:
        raise ValueError("Origin is outside this routing region.")
    access = facility_access(scenario.region)
    distances = costs(
        scenario.conditions.network("distance", scenario.region),
        origin,
        [node for node, _ in access.values()],
    )
    times = costs(
        scenario.conditions.network("time", scenario.region),
        origin,
        [node for node, _ in access.values()],
    )
    rows = []
    for facility in data.facilities.values():
        if facility.kind != "hospital" or not facility.name:
            continue
        node, _ = access.get(facility.id, (None, None))
        rows.append(
            {
                **facility.model_dump(mode="json"),
                "straight_m": round(degrees_distance(data.nodes[origin], facility.position), 1),
                "road_m": round(distances[node], 1) if node in distances else None,
                "eta_s": round(times[node], 1) if node in times else None,
                "access_node": node,
            }
        )
    ranking = {}
    for key in ("straight_m", "road_m", "eta_s"):
        ordered = sorted((item for item in rows if item[key] is not None), key=lambda item: item[key])
        ranking[key] = ordered[:5]
    return ranking

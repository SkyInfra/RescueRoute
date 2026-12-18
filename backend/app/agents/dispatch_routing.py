"""Compare geographical searches under identical inputs and verify their directed paths."""

from math import isfinite
from time import perf_counter

from ..algorithms.common import ACTIVE_JOB, Job, checkpoint
from ..algorithms.search import SEARCH, search


def valid_route(graph, route, start, goal):
    path, edges = route["path"], route["edge_ids"]
    if (
        route["status"] != "found"
        or not path
        or path[0] != start
        or path[-1] != goal
        or len(edges) != len(path) - 1
    ):
        return False
    for index, key in enumerate(edges):
        edge = graph.data.edges.get(key)
        if not edge:
            return False
        road = edge.road
        if (
            (road.u, road.v) != (path[index], path[index + 1])
            or road.corridor in graph.closed
            or len(road.shape) < 2
            or any(not isfinite(value) for point in road.shape for value in point)
        ):
            return False
    return True


def choose_route(routes, objective):
    """Pin the objective, then break ties by time, distance, edges and stable names."""
    valid = [route for route in routes if route["status"] == "found"]
    return min(
        valid,
        key=lambda route: (
            route["path_length"] if objective == "edges" else route["path_cost"],
            route["travel_seconds"],
            route["distance_m"],
            route["path_length"],
            route["algorithm"],
        ),
        default=None,
    )


def compare_routes(graph, start, goal, objective, budget=0.65):
    results = []
    for algorithm in SEARCH:
        checkpoint()
        started = perf_counter()
        parent = ACTIVE_JOB.get()
        job = Job(budget)
        if parent is not None:
            job.cancelled = parent.cancelled
            job.deadline = min(job.deadline, parent.deadline)
        token = ACTIVE_JOB.set(job)
        try:
            route = search(graph, start, goal, algorithm, max_depth=16, trace_limit=12)
        except TimeoutError:
            route = {
                "algorithm": algorithm,
                "status": "execution_limit",
                "compute_ms": (perf_counter() - started) * 1000,
                "termination": "Per-search computation limit reached.",
                "edge_ids": [],
                "path": [],
                "path_cost": None,
            }
        finally:
            ACTIVE_JOB.reset(token)
        if route["status"] == "found":
            if valid_route(graph, route, start, goal):
                measures = graph.describe(route["edge_ids"])
                route.update(measures)
                route["hazard_cost"] = round(
                    sum(
                        graph.travel_time(graph.data.edges[key])
                        + graph.penalties.get(graph.data.edges[key].road.corridor, 0)
                        for key in route["edge_ids"]
                    ),
                    6,
                )
            else:
                route["status"] = "invalid"
        route.setdefault("termination", route["status"].replace("_", " "))
        if "trace" in route:
            route["trace"] = [
                {
                    key: value
                    for key, value in frame.items()
                    if key not in {"visited", "frontier", "frontier_edges"}
                }
                for frame in route["trace"]
            ]
        results.append(route)
    selected = choose_route(results, objective)
    return {
        "start": start,
        "goal": goal,
        "objective": objective,
        "routes": results,
        "selected": selected,
        "reason": (
            f"{selected['algorithm'].upper()} had the best {objective} objective. "
            "Ties use travel time, distance, road count, then stable algorithm name."
            if selected
            else "No completed search returned a valid open directed route."
        ),
    }

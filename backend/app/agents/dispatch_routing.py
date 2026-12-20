"""Compare geographical searches under identical inputs and verify their directed paths."""

from math import isfinite
from time import perf_counter
from uuid import uuid4

from ..algorithms.common import ACTIVE_JOB, Job, JobCancelled, checkpoint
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
            or not graph.allows(edge)
            or len(road.shape) < 2
            or any(not isfinite(value) for point in road.shape for value in point)
        ):
            return False
    return True


def objective_value(route, objective):
    return route["path_length"] if objective == "edges" else route["path_cost"]


def choose_route(routes, objective):
    """Tie-break equal objective values by time, distance, edges and algorithm name."""
    valid = [route for route in routes if route["status"] == "found"]
    return min(
        valid,
        key=lambda route: (
            objective_value(route, objective),
            route["travel_seconds"],
            route["distance_m"],
            route["path_length"],
            route["algorithm"],
        ),
        default=None,
    )


def summarize(routes, objective):
    selected = choose_route(routes, objective)
    groups = {}
    for route in routes:
        if route["status"] == "found":
            groups.setdefault(tuple(route["edge_ids"]), []).append(route["algorithm"])
    ties = [
        route["algorithm"]
        for route in routes
        if selected
        and route["status"] == "found"
        and objective_value(route, objective) == objective_value(selected, objective)
    ]
    return {
        "selected": selected,
        "groups": [
            {"edge_ids": list(edges), "algorithms": algorithms} for edges, algorithms in groups.items()
        ],
        "ties": ties,
    }


def compare_routes(graph, start, goal, objective, budget=0.65, progress=None):
    identity = {
        "id": uuid4().hex,
        "start": start,
        "goal": goal,
        "objective": objective,
        "conditions": {
            "closed_corridors": sorted(graph.closed),
            "traffic": graph.traffic.copy(),
            "hazard_penalties": graph.penalties.copy(),
        },
    }
    results = []

    def publish(current, status):
        upcoming = [name for name in SEARCH if name not in {row["algorithm"] for row in results}]
        rows = results + [
            {"algorithm": name, "status": status if name == current else "waiting"} for name in upcoming
        ]
        if progress:
            progress(identity | {"routes": rows, **summarize(rows, objective), "pending": True})

    publish(None, "waiting")
    for algorithm in SEARCH:
        checkpoint()
        publish(algorithm, "computing")
        started = perf_counter()
        parent = ACTIVE_JOB.get()
        job = Job(budget)
        if parent is not None:
            job.cancelled = parent.cancelled
            job.deadline = min(job.deadline, parent.deadline)
        token = ACTIVE_JOB.set(job)
        try:
            route = search(graph, start, goal, algorithm, max_depth=16, trace_limit=96, compact=True)
        except (TimeoutError, ValueError, RuntimeError, JobCancelled) as error:
            status = (
                "execution_limit"
                if isinstance(error, TimeoutError)
                else "cancelled"
                if isinstance(error, JobCancelled)
                else "failed"
            )
            route = {
                "algorithm": algorithm,
                "status": status,
                "compute_ms": (perf_counter() - started) * 1000,
                "termination": str(error),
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
                        * graph.data.edges[key].fraction
                        for key in route["edge_ids"]
                    ),
                    6,
                )
            else:
                route["status"] = "invalid"
        route.setdefault(
            "termination",
            {
                "found": "Reached the destination on an open directed path.",
                "unreachable": "Exhausted reachable candidates.",
                "depth_limit": "No path found within the configured depth limit.",
                "budget": "Reached the IDS expansion limit.",
                "invalid": "The returned road path failed directed accessibility checks.",
            }.get(route["status"], route["status"].replace("_", " ")),
        )
        if route["status"] == "budget":
            route["status"] = "execution_limit"
        route["valid"] = route["status"] == "found"
        results.append(route)
        publish(None, "waiting")
        if route["status"] == "cancelled":
            raise JobCancelled("The route comparison was cancelled.")
    decision = summarize(results, objective)
    selected = decision["selected"]
    weights = {
        "time": "estimated travel time",
        "distance": "distance",
        "hazard": "hazard-adjusted cost",
        "edges": "road-edge count",
    }
    return identity | {
        "routes": results,
        **decision,
        "reason": (
            f"{selected['algorithm'].upper()} minimized {weights[objective]} among valid routes. "
            "Equal objectives are compared by travel time, distance, road count and algorithm name."
            if selected
            else "No completed search returned a valid open directed route."
        ),
    }

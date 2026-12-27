"""Run from the repository root with python -m docs.benchmark."""

import hashlib
import json
import platform
from pathlib import Path
from statistics import median

from backend.app.agents.dispatch_routing import valid_route
from backend.app.algorithms.search import SEARCH, search
from backend.app.geography.network import dataset
from backend.app.geography.scenario import OptimizeInput, demo_scenario, optimize


def measure():
    scenario = demo_scenario()
    data = dataset()
    graph = data.view("time")
    source, target = scenario.units[1].node, scenario.emergencies[0].node
    keys = (
        "status",
        "path_length",
        "distance_m",
        "travel_seconds",
        "path_cost",
        "expanded",
        "unique",
        "max_frontier",
    )
    methods = list(SEARCH)
    results = {method: {} for method in methods}
    # Warm each algorithm once, then rotate the first method over ten rounds.
    for round_id in range(-1, 10):
        offset = round_id % len(methods)
        for method in methods[offset:] + methods[:offset]:
            route = search(graph, source, target, method, max_depth=16, record=False)
            if route["status"] == "found" and not valid_route(graph, route, source, target):
                raise ValueError(f"Invalid route from {method}")
            metrics = {key: route.get(key) for key in keys}
            if round_id == -1:
                results[method] = {"metrics": metrics, "samples_ms": []}
            elif results[method]["metrics"] != metrics:
                raise ValueError(f"Inconsistent repeated results for {method}")
            else:
                results[method]["samples_ms"].append(route["compute_ms"])
    for row in results.values():
        row["median_ms"] = median(row["samples_ms"])
    ga = optimize(OptimizeInput(scenario=scenario, algorithm="genetic_algorithm"))
    return {
        "system": [
            platform.system(),
            platform.mac_ver()[0] or platform.release(),
            platform.machine(),
            platform.python_version(),
        ],
        "region": scenario.region,
        "vertices": len(data.nodes),
        "edges": len(data.edges),
        "sha256": hashlib.sha256(Path("data/geography/islamabad.json").read_bytes()).hexdigest(),
        "start": source,
        "goal": target,
        "objective": "time",
        "results": results,
        "optimization": {
            k: ga[k]
            for k in ("parameters", "initial", "initial_cost", "best", "best_cost", "generations")
        },
    }


if __name__ == "__main__":
    print(json.dumps(measure(), indent=2))

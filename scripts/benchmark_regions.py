"""Measure installed graphs and genuine Python geographical algorithms."""

import argparse
import json
from pathlib import Path
from statistics import median
from time import perf_counter

from backend.app.algorithms.search import search
from backend.app.geography.network import cached_dataset, dataset
from backend.app.geography.registry import CITIES, pack_path
from backend.app.geography.scenario import OptimizeInput, allocate, demo_scenario, optimize


def run():
    measurements = {}
    for city, (name, region, center) in CITIES.items():
        cached_dataset.cache_clear()
        started = perf_counter()
        data = dataset(region)
        startup = (perf_counter() - started) * 1000
        scene = demo_scenario(region, center)
        origin, target = scene.units[1].node, scene.emergencies[0].node
        selected = search(data.view("time"), origin, target)
        allocation = allocate(scene)
        measurements[city] = {
            "name": name,
            "region": region,
            "bytes": pack_path(region).stat().st_size,
            "metadata": data.extract.metadata,
            "mapped_facilities": len(data.facilities),
            "mapped_hospitals": sum(item.kind == "hospital" for item in data.facilities.values()),
            "cold_pack_ms": round(startup, 3),
            "allocation_status": allocation["status"],
            "example_route": {k: v for k, v in selected.items() if k not in {"trace", "run_id"}},
        }
    data = dataset("metro")
    start, goal = [data.snap(CITIES[city][2], 1500)[0] for city in ("islamabad", "rawalpindi")]
    intercity = {}
    for alg in ("astar", "ucs", "bfs"):
        runs = [search(data.view("time"), start, goal, alg) for _ in range(5)]
        intercity[alg] = {
            key: value for key, value in runs[0].items() if key not in {"trace", "run_id", "compute_ms"}
        }
        intercity[alg]["median_compute_ms"] = round(median(item["compute_ms"] for item in runs), 3)
    flagship = demo_scenario()
    park = dataset()
    sample = {}
    for algorithm in ("bfs", "dfs", "ids", "ucs", "astar"):
        runs = [
            search(park.view("time"), flagship.units[1].node, flagship.emergencies[0].node, algorithm)
            for _ in range(9)
        ]
        sample[algorithm] = {
            key: value for key, value in runs[0].items() if key not in {"trace", "run_id", "compute_ms"}
        }
        sample[algorithm]["median_compute_ms"] = round(median(run["compute_ms"] for run in runs), 3)
    approaches = {}
    for method in ("hill_climbing", "genetic_algorithm"):
        output = optimize(OptimizeInput(scenario=flagship, algorithm=method, seed=42, generations=8))
        approaches[method] = {
            key: value for key, value in output.items() if key not in ("trace", "legs")
        }
    return {
        "cities": measurements,
        "intercity": {"start": start, "goal": goal, "runs": intercity},
        "park_road": {"search": sample, "optimization": approaches},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("artifacts/v5/measurements.json"))
    args = parser.parse_args()
    args.output.write_text(json.dumps(run(), ensure_ascii=False, indent=2) + "\n")


if __name__ == "__main__":
    main()

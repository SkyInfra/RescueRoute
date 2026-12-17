"""Run repeatable local search and optimization measurements."""

import json
from pathlib import Path
from statistics import median

from backend.app.agents.optimization_agent import OptimizationAgent
from backend.app.algorithms.search import SEARCH, search
from backend.app.models import City
from backend.app.scenarios import PRESETS
from backend.app.simulation import Simulation


def benchmark():
    city = City(PRESETS["weighted"])
    rows = []
    for name in SEARCH:
        runs = [search(city, (1, 5), (7, 5), name, record=False) for _ in range(31)]
        row = {
            key: runs[0][key]
            for key in (
                "algorithm",
                "status",
                "path_length",
                "path_cost",
                "expanded",
                "unique",
                "max_frontier",
            )
        }
        row["median_compute_ms"] = median(run["compute_ms"] for run in runs)
        rows.append(row)
    optimization = []
    for name in ("hill_climbing", "genetic_algorithm"):
        runs = [
            OptimizationAgent().decide(
                PRESETS["genetic"],
                name,
                population=24,
                generations=24,
                mutation=0.2,
                crossover=0.8,
                seed=42,
            )
            for _ in range(7)
        ]
        row = {
            key: runs[0][key]
            for key in ("algorithm", "initial_cost", "best_cost", "improvement", "best")
        }
        row["median_compute_ms"] = median(run["compute_ms"] for run in runs)
        optimization.append(row)
    sim = Simulation(PRESETS["complete"])
    while sim.state != "complete":
        sim.step()
    return {
        "search_parameters": {
            "scenario": "Weighted Terrain",
            "start": [1, 5],
            "goal": [7, 5],
            "tracing": False,
            "max_depth": 16,
            "repeats": 31,
        },
        "search": rows,
        "optimization_parameters": {
            "scenario": "Genetic Algorithm Optimization",
            "repeats": 7,
            "seed": 42,
            "population": 24,
            "generations": 24,
            "mutation": 0.2,
            "crossover": 0.8,
        },
        "optimization": optimization,
        "complete_mission": {
            "ticks": sim.tick,
            **sim.snapshot()["stats"],
            "replans": sum(event["event"] == "replan" for event in sim.events),
        },
    }


if __name__ == "__main__":
    result = json.dumps(benchmark(), indent=2)
    Path("artifacts/benchmarks.json").write_text(result + "\n")
    print(result)

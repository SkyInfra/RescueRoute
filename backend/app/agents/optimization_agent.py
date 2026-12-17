"""Evaluate victim-order permutations on directed traversable route costs."""

from time import perf_counter

from ..algorithms.common import Trace
from ..algorithms.genetic_algorithm import genetic_algorithm
from ..algorithms.hill_climbing import hill_climbing
from ..algorithms.search import search
from ..models import City


class OptimizationAgent:
    def perceive(self, scenario):
        if not scenario.vehicles or not scenario.victims:
            raise ValueError("The scenario needs a vehicle and at least one victim.")
        points = {victim.id: victim.position for victim in scenario.victims}
        points["@start"] = scenario.vehicles[0].position
        city = City(scenario)
        return {
            (a, b): search(city, points[a], points[b], record=False)
            for a in points
            for b in points
            if a != b and b != "@start"
        }

    def decide(self, scenario, algorithm, **params):
        started = perf_counter()
        routes = self.perceive(scenario)
        initial = tuple(victim.id for victim in scenario.victims)
        trace = Trace(algorithm)
        if any(result["path_cost"] is None for result in routes.values()):
            return {
                "status": "unreachable",
                "trace": [],
                "initial": initial,
                "unreachable": [pair for pair, route in routes.items() if not route["path"]],
            }

        def score(sequence):
            return sum(routes[pair]["path_cost"] for pair in zip(("@start", *sequence), sequence))

        if algorithm == "hill_climbing":
            best, history = hill_climbing(initial, score, trace, params["generations"])
        else:
            best, history = genetic_algorithm(
                initial,
                score,
                trace,
                size=params["population"],
                generations=params["generations"],
                mutation=params["mutation"],
                crossover=params["crossover"],
                seed=params["seed"],
            )

        def route(sequence):
            legs = [routes[pair]["path"] for pair in zip(("@start", *sequence), sequence)]
            return legs[0] + [point for leg in legs[1:] for point in leg[1:]]

        def bends(path):
            """Keep the endpoints and turns of the actual route for the comparison overlay."""
            return (
                path[:1]
                + [
                    b
                    for a, b, c in zip(path, path[1:], path[2:])
                    if (b[0] - a[0], b[1] - a[1]) != (c[0] - b[0], c[1] - b[1])
                ]
                + path[-1:]
            )

        initial_cost, best_cost = score(initial), score(best)
        return {
            "status": "optimized",
            "algorithm": algorithm,
            "initial": initial,
            "best": best,
            "initial_path": route(initial),
            "best_path": route(best),
            "route_legs": {
                f"{source}:{target}": bends(result["path"])
                for (source, target), result in routes.items()
            },
            "history": history,
            "initial_cost": initial_cost,
            "best_cost": best_cost,
            "improvement": 100 * (initial_cost - best_cost) / max(1, initial_cost),
            "compute_ms": (perf_counter() - started) * 1000,
            "trace": trace.events,
            "trace_truncated": trace.total > len(trace.events),
        }

"""Combine Prolog priority recommendations with Python CSP assignments."""

from ..algorithms.csp import solve_csp
from .reasoning_agent import ReasoningAgent


class DispatchAgent:
    def perceive(self, simulation):
        return [
            victim
            for victim in simulation.scenario.victims
            if simulation.victim_status[victim.id] == "pending"
        ]

    def decide(self, simulation):
        pending = self.perceive(simulation)
        if not pending:
            return {}
        try:
            recommendations = ReasoningAgent().decide(
                simulation.scenario, "prolog", city=simulation.city
            )["rows"]
            priority = list(dict.fromkeys(row["victim"] for row in recommendations))
            simulation.log(
                "reasoning", f"Prolog evaluated {len(recommendations)} candidate conclusions."
            )
        except RuntimeError:
            priority = [
                v.id
                for v in sorted(
                    pending, key=lambda v: ("critical", "severe", "moderate").index(v.severity)
                )
            ]
            simulation.log("reasoning_unavailable", "Prolog unavailable. Using severity ordering.")
        vehicles = [
            unit.spec.model_copy(update={"position": unit.position, "fuel": unit.fuel})
            for unit in simulation.vehicles.values()
            if not unit.tasks
        ]
        result = solve_csp(simulation.city, vehicles, pending, simulation.beds, priority)
        if result["status"] == "solved":
            return result["assignments"]
        assignments = {}
        for victim in sorted(pending, key=lambda v: priority.index(v.id) if v.id in priority else 99):
            if victim.hospital and simulation.beds <= sum(
                simulation.victims[vid].hospital for vid in assignments
            ):
                continue
            available = [v for v in vehicles if v.id not in assignments.values()]
            attempt = solve_csp(simulation.city, available, [victim], simulation.beds)
            assignments.update(attempt["assignments"])
        return assignments

    def act(self, simulation, assignments, preview=False):
        for victim, vehicle in assignments.items():
            simulation.vehicles[vehicle].tasks.append(victim)
            simulation.victim_status[victim] = "assigned"
            if simulation.victims[victim].hospital:
                simulation.beds -= 1
            if preview:
                simulation.log("assignment", f"CSP assigned {vehicle} to {victim}.")
            else:
                simulation.log("dispatch", f"{vehicle} dispatched to {victim}.")
        for victim in self.perceive(simulation):
            simulation.victim_status[victim.id] = "unreachable"
            simulation.log("unreachable", f"No feasible assignment for {victim.id}.")

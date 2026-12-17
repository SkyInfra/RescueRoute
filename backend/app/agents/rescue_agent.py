"""Rescue unit perception, route selection, movement and simulated delivery."""

from copy import copy
from dataclasses import dataclass, field

from ..algorithms.search import search
from ..models import Point, Vehicle


@dataclass
class RescueVehicleAgent:
    spec: Vehicle
    position: Point
    fuel: int
    tasks: list[str] = field(default_factory=list)
    route: list[Point] = field(default_factory=list)
    onboard: bool = False
    revision: int = -1
    waiting: int = 0

    def perceive(self, simulation):
        victim = simulation.victims[self.tasks[0]]
        return simulation.city.hospitals() if self.onboard else [victim.position]

    def decide(self, simulation):
        candidates = [
            search(simulation.city, self.position, target, simulation.algorithm)
            for target in self.perceive(simulation)
        ]
        found = [result for result in candidates if result["path"] and result["path_cost"] <= self.fuel]
        result = (
            min(found, key=lambda route: route["path_cost"])
            if found
            else (candidates[0] if candidates else None)
        )
        if result is not None:
            simulation.last_search = result
            simulation.searches.append(
                {key: val for key, val in result.items() if key not in ("trace", "path")}
            )
        self.route = result["path"][1:] if found else []
        if self.revision >= 0 and self.revision != simulation.revision:
            simulation.log("replan", f"{self.spec.id} recalculated its route after the incident.")
        self.revision = simulation.revision
        return bool(found)

    def detour(self, simulation):
        """Find an alternate route around the current vehicle positions."""
        city = copy(simulation.city)
        city.grid = [row.copy() for row in simulation.city.grid]
        for unit in simulation.vehicles.values():
            if unit is not self:
                x, y = unit.position
                city.grid[y][x] = "blocked"
        alternatives = [
            search(city, self.position, destination, simulation.algorithm, record=False)
            for destination in self.perceive(simulation)
        ]
        feasible = [route for route in alternatives if route["path"] and route["path_cost"] <= self.fuel]
        if feasible:
            self.route = min(feasible, key=lambda route: route["path_cost"])["path"][1:]
            simulation.log("detour", f"{self.spec.id} recalculated around occupied cells.")

    def fail(self, simulation, reason):
        for victim in self.tasks:
            simulation.victim_status[victim] = "unreachable"
            if simulation.victims[victim].hospital:
                simulation.beds += 1
            simulation.log("unreachable", f"{victim}: {reason}")
        self.tasks.clear()
        self.route.clear()
        self.onboard = False

    def act(self, simulation):
        if not self.tasks:
            # Clear occupied hospital entrances when another unit needs delivery.
            if self.position in simulation.city.hospitals() and any(
                unit.onboard for unit in simulation.vehicles.values() if unit is not self
            ):
                occupied = {unit.position for unit in simulation.vehicles.values()}
                self.position = next(
                    (p for p in simulation.city.neighbors(self.position) if p not in occupied),
                    self.position,
                )
            return
        if not self.route or self.revision != simulation.revision:
            blocked_route = simulation.prepared and any(
                not simulation.city.passable(cell) for cell in self.route
            )
            if not self.decide(simulation):
                self.fail(simulation, "route unavailable or fuel exhausted")
                return
            if blocked_route:
                simulation.log(
                    "hold",
                    f"{self.spec.id} held position for one tick before taking the replacement route.",
                )
                return
        if self.route:
            target = self.route[0]
            if any(
                unit is not self and unit.position == target for unit in simulation.vehicles.values()
            ):
                self.waiting += 1
                if self.waiting == 2:
                    self.detour(simulation)
                if self.waiting >= 10:
                    self.fail(simulation, "vehicle occupancy prevented passage")
                return
            self.waiting = 0
            self.position = self.route.pop(0)
            self.fuel -= simulation.city.cost(self.position)
        if not self.route:
            victim = self.tasks[0]
            if not self.onboard and simulation.victims[victim].hospital:
                self.onboard = True
                simulation.victim_status[victim] = "transporting"
                simulation.log("pickup", f"{self.spec.id} picked up {victim}.")
            else:
                self.tasks.pop(0)
                self.onboard = False
                simulation.victim_status[victim] = "rescued"
                simulation.log("rescue", f"{self.spec.id} completed rescue for {victim}.")

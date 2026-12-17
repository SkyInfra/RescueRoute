"""Authoritative deterministic tick engine with bounded mission history."""

from collections import deque

from .agents.dispatch_agent import DispatchAgent
from .agents.incident_agent import IncidentAgent
from .agents.rescue_agent import RescueVehicleAgent
from .models import City


class Simulation:
    def __init__(self, scenario, algorithm="astar"):
        self.scenario, self.algorithm = scenario.model_copy(deep=True), algorithm
        self.city = City(scenario)
        self.tick, self.revision = 0, 0
        self.state = "ready"
        self.speed = 1
        self.pending = sorted(scenario.incidents, key=lambda event: event.tick)
        self.active = []
        self.victims = {victim.id: victim for victim in scenario.victims}
        self.victim_status = dict.fromkeys(self.victims, "pending")
        self.vehicles = {v.id: RescueVehicleAgent(v, v.position, v.fuel) for v in scenario.vehicles}
        self.events = deque(maxlen=240)
        self.searches = deque(maxlen=100)
        self.last_search = None
        self.prepared = False
        self.plans = {}
        self.beds = scenario.hospital_capacity
        self.dispatcher = DispatchAgent()
        self.monitor = IncidentAgent()
        self.monitor.update(self)
        self.log("ready", f"{scenario.name} loaded.")

    def log(self, event, message):
        self.events.append({"tick": self.tick, "event": event, "message": message})

    def prepare(self):
        """Run actual dispatch and pathfinding at tick zero without moving a unit."""
        self.dispatcher.act(self, self.dispatcher.decide(self), preview=True)
        for unit in self.vehicles.values():
            if unit.tasks:
                unit.decide(self)
                if self.last_search:
                    self.plans[unit.spec.id] = self.last_search
        self.prepared = True
        self.state = "planned"
        self.log(
            "plan_ready",
            f"{len(self.plans)} initial routes evaluated. Units remain at their starting positions.",
        )

    def step(self):
        if self.state in {"complete", "stopped"}:
            return
        if self.tick == 0:
            if self.prepared:
                self.log("dispatch", "Units released to follow their planned routes.")
            else:
                self.dispatcher.act(self, self.dispatcher.decide(self))
        self.tick += 1
        self.monitor.update(self)
        for vehicle in self.vehicles.values():
            vehicle.act(self)
        if not any(unit.tasks for unit in self.vehicles.values()) or self.tick >= 2000:
            for unit in self.vehicles.values():
                if unit.tasks:
                    unit.fail(self, "mission tick limit reached")
            self.state = "complete"
            self.log("complete", "Mission concluded.")

    def snapshot(self, include_trace=False):
        statuses = list(self.victim_status.values())
        return {
            "name": self.scenario.name,
            "description": self.scenario.description,
            "costs": self.city.costs,
            "prepared": self.prepared,
            "plans": self.plans
            if include_trace
            else {
                unit: {key: value for key, value in plan.items() if key != "trace"}
                for unit, plan in self.plans.items()
            },
            "grid": self.city.grid,
            "algorithm": self.algorithm,
            "state": self.state,
            "tick": self.tick,
            "speed": self.speed,
            "stats": {
                "victims": len(statuses),
                "rescued": statuses.count("rescued"),
                "unreachable": statuses.count("unreachable"),
                "incidents": len(self.active),
                "available": sum(
                    unit.spec.available and not unit.tasks for unit in self.vehicles.values()
                ),
                "dispatched": 0
                if self.state == "planned"
                else sum(bool(unit.tasks) for unit in self.vehicles.values()),
            },
            "vehicles": [
                unit.spec.model_dump()
                | {
                    "position": unit.position,
                    "fuel": unit.fuel,
                    "tasks": unit.tasks,
                    "route": unit.route,
                    "onboard": unit.onboard,
                }
                for unit in self.vehicles.values()
            ],
            "victims": [
                victim.model_dump() | {"status": self.victim_status[victim.id]}
                for victim in self.victims.values()
            ],
            "incidents": [incident.model_dump() for incident in self.active],
            "events": list(self.events),
            "searches": list(self.searches),
            "last_search": self.last_search
            if include_trace
            else (
                {k: v for k, v in self.last_search.items() if k != "trace"} if self.last_search else None
            ),
        }

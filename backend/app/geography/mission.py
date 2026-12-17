"""Authoritative simulated road following and dynamic route replacement."""

from bisect import bisect_left
from itertools import accumulate, pairwise
from math import atan2, cos, degrees, radians

from ..algorithms.search import search
from .network import dataset, degrees_distance
from .scenario import allocate, facility_access


class Mission:
    def __init__(self, scenario, algorithm, objective, allocation=None):
        self.scenario, self.algorithm, self.objective = scenario, algorithm, objective
        self.allocation = allocation or allocate(scenario)
        self.incident = scenario.emergencies[0]
        chosen = self.allocation["assignments"].get(self.incident.id)
        self.unit = next((unit for unit in scenario.units if unit.id == chosen), None)
        self.phase = "response"
        self.status = "ready" if self.unit else "unassigned"
        self.node = self.unit.node if self.unit else self.incident.node
        self.goal = self.incident.node
        self.offset = 0.0
        self.total = 0.0
        self.traversed = 0.0
        self.edge_index = 0
        self.route = None
        self.previous = None
        self.replan = None
        self.position = dataset().nodes[self.node]
        self.bearing = 0.0
        self.events = []
        self.revision = 0
        self.add_event(
            "allocation",
            f"CSP selected {chosen} for {self.incident.id}."
            if self.unit
            else "CSP found no feasible allocation for the primary simulated incident.",
        )
        if self.unit:
            self.plan()

    def add_event(self, kind, message):
        self.events.append({"event": kind, "seconds": round(self.total, 1), "message": message})
        self.events = self.events[-80:]
        self.revision += 1

    def graph(self):
        return self.scenario.conditions.network(self.objective)

    def plan(self, origin=None):
        self.route = search(self.graph(), origin or self.node, self.goal, self.algorithm)
        self.edge_index = 0
        if origin is None:
            self.offset = 0.0
            self.position = dataset().nodes[self.node]
        if not self.route["path"]:
            self.status = "unreachable"
            self.add_event(
                "unreachable",
                f"{self.algorithm.upper()} found no open directed route to the destination.",
            )
            return
        self.add_event(
            "route",
            f"{self.algorithm.upper()} selected {self.route['path_length']} road segments "
            f"covering {self.route['distance_m']:,.0f} m.",
        )

    def control(self, action):
        if action == "pause" and self.status == "moving":
            self.status = "paused"
            self.add_event("pause", "Simulated vehicle paused.")
        elif action == "start" and self.status in {"ready", "paused", "held"}:
            self.status = "moving"
            self.add_event("dispatch", f"{self.unit.id} is following the calculated geographical route.")
        elif action == "stop" and self.status not in {"complete", "stopped"}:
            self.status = "stopped"
            self.add_event("stop", "Simulated mission stopped.")
        else:
            raise ValueError(f"Cannot {action} a mission that is {self.status}.")

    def close(self, identifier):
        roads = dataset().edges
        if identifier not in roads or len(self.scenario.conditions.closures) >= 100:
            raise ValueError("Choose a cached road segment and keep at most 100 closures.")
        corridor = roads[identifier].road.corridor
        if corridor in self.graph().closed:
            return
        old_measures = self.remaining()
        old = old_measures["edge_ids"]
        self.scenario.conditions.closures.append(identifier)
        name = roads[identifier].road.name or "the selected road segment"
        self.add_event("closure", f"Simulation closed {name} in both mapped directions of this segment.")
        if self.status not in {"ready", "moving", "paused", "held"} or not intended_closure(
            old, corridor
        ):
            return
        # Keep the actual position while finishing an open current segment.
        # If the current edge itself closed, resume planning at its last confirmed vertex.
        current = roads[old[0]] if old else None
        preserve = current if current and self.offset and current.road.corridor != corridor else None
        self.previous = old
        if preserve:
            self.plan(preserve.road.v)
            if self.route["path"]:
                self.route["edge_ids"].insert(0, preserve.road.id)
                self.route["path"].insert(0, preserve.road.u)
                self.route.update(self.graph().describe(self.route["edge_ids"]))
                self.route["path_length"] = len(self.route["edge_ids"])
        else:
            self.plan()
        replacement = self.remaining()
        found = bool(self.route["path"])
        self.replan = {
            "previous": old_measures,
            "replacement": replacement,
            "distance_delta_m": round(replacement["distance_m"] - old_measures["distance_m"], 2)
            if found
            else None,
            "time_delta_s": round(replacement["travel_seconds"] - old_measures["travel_seconds"], 2)
            if found
            else None,
        }
        if self.route["path"]:
            self.status = "held"
            self.add_event(
                "replan",
                "The closure intersected the current route. The vehicle is held for review of the alternative.",
            )

    def remaining(self):
        remaining = self.route["edge_ids"][self.edge_index :] if self.route else []
        graph = self.graph()
        values = graph.describe(remaining)
        if remaining:
            segment = dataset().edges[remaining[0]]
            completed = self.offset / segment.meters
            values["distance_m"] = max(0, round(values["distance_m"] - self.offset, 2))
            values["travel_seconds"] = max(
                0, round(values["travel_seconds"] - completed * segment.seconds, 2)
            )
            values["path_cost"] = max(
                0, round(values["path_cost"] - completed * graph.price(segment), 6)
            )
        return values

    def locate(self, segment):
        geometry = segment.road.shape
        lengths = [degrees_distance(a, b) for a, b in pairwise(geometry)]
        stops = list(accumulate(lengths, initial=0.0))
        target = stops[-1] * min(self.offset / segment.meters, 1.0)
        index = max(1, min(len(geometry) - 1, bisect_left(stops, target)))
        a, b = geometry[index - 1 : index + 1]
        fraction = (target - stops[index - 1]) / lengths[index - 1] if lengths[index - 1] else 0
        self.position = (a[0] + (b[0] - a[0]) * fraction, a[1] + (b[1] - a[1]) * fraction)
        self.bearing = round(
            (degrees(atan2((b[0] - a[0]) * cos(radians(a[1])), b[1] - a[1])) + 360) % 360
        )

    def tick(self, seconds):
        if self.status != "moving" or not self.route:
            return
        self.revision += 1
        remaining = seconds
        while remaining > 0 and self.status == "moving":
            if self.edge_index == len(self.route["edge_ids"]):
                if self.phase == "response" and self.incident.transport:
                    self.phase = "transport"
                    self.goal = facility_access()[self.scenario.facility][0]
                    self.add_event(
                        "pickup",
                        "Reached the emergency. Simulated pickup complete; planning transport to the mapped hospital access point.",
                    )
                    self.plan()
                else:
                    self.status = "complete"
                    self.add_event(
                        "arrival",
                        "Simulated hospital transport complete."
                        if self.phase == "transport"
                        else "Reached the emergency. Simulated on-site response complete.",
                    )
                continue
            segment = dataset().edges[self.route["edge_ids"][self.edge_index]]
            velocity = segment.meters / segment.seconds
            needed = (segment.meters - self.offset) / velocity
            used = min(needed, remaining)
            self.offset += used * velocity
            self.total += used
            self.traversed += used * velocity
            remaining -= used
            self.locate(segment)
            if used == needed:
                self.node = segment.road.v
                self.edge_index += 1
                self.offset = 0.0

    def snapshot(self, trace=False):
        route = self.route
        if route and not trace:
            route = {key: value for key, value in route.items() if key != "trace"}
        return {
            "status": self.status,
            "phase": self.phase,
            "algorithm": self.algorithm,
            "incident": self.incident.id,
            "vehicle": self.unit.id if self.unit else None,
            "position": self.position,
            "bearing": self.bearing,
            "seconds": round(self.total, 2),
            "traveled_m": round(self.traversed, 2),
            "remaining": self.remaining(),
            "route": route,
            "previous_edges": self.previous or [],
            "replan": self.replan,
            "closures": self.scenario.conditions.closures,
            "events": self.events,
            "revision": self.revision,
        }


def intended_closure(edges, corridor):
    return any(dataset().edges[identifier].road.corridor == corridor for identifier in edges)

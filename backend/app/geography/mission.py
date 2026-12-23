"""Authoritative simulated road following and dynamic route replacement."""

from bisect import bisect_left
from itertools import accumulate, pairwise
from math import atan2, cos, degrees, radians

from ..algorithms.search import search
from .network import dataset, degrees_distance
from .scenario import allocate, facility_access


class Mission:
    def __init__(self, scenario, algorithm, objective, allocation=None, incident_id=None, *, data=None):
        self.scenario, self.algorithm, self.objective = scenario, algorithm, objective
        self.allocation = allocation or allocate(scenario)
        self.data = data or dataset(scenario.region)
        self.incident = next(
            (item for item in scenario.emergencies if item.id == incident_id), scenario.emergencies[0]
        )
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
        self.occupied = None
        self.replan = None
        self.road_change = None
        self.replan_count = 0
        self.leg_estimates = {}
        self.position = self.data.nodes[self.node]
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
        return self.scenario.conditions.network(self.objective, self.scenario.region)

    def plan(self, origin=None):
        self.route = search(self.graph(), origin or self.node, self.goal, self.algorithm)
        self.edge_index = 0
        if origin is None:
            self.offset = 0.0
            self.position = self.data.nodes[self.node]
        if not self.route["path"]:
            self.status = "unreachable"
            self.add_event(
                "unreachable",
                f"{self.algorithm.upper()} found no open directed route to the destination.",
            )
            return
        self.leg_estimates.setdefault(self.phase, self.route["travel_seconds"])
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
        roads = self.data.edges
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
        affected = self.status in {"ready", "moving", "paused", "held"} and any(
            roads[key].road.corridor == corridor for key in old
        )
        self.road_change = {"name": name, "affected": affected, "reopened": False}
        self.replan = None
        if not affected:
            self.add_event("route_unchanged", "The closed segment is outside the remaining route.")
            return
        self.replan_count += 1
        self.previous = old
        self.occupied = roads[old[0]] if old and self.offset else None
        self.replan_from_position()
        replacement = self.remaining()
        found = bool(self.route and self.route["path"])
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
        if found:
            self.status = "held"
            self.add_event(
                "replan",
                "The closure intersected the current route. The vehicle is held for review of the alternative.",
            )

    def replan_from_position(self):
        # Hold on a closed occupied road. Once open, finish only its untraveled portion.
        current = self.occupied
        if not current:
            self.plan()
            return
        if not self.graph().allows(current):
            self.status = "unreachable"
            self.route = None
            self.add_event("blocked", "Holding on the occupied road until it reopens.")
            return
        self.plan(current.road.v)
        if self.route["path"]:
            edges = [current.road.id, *self.route["edge_ids"]]
            self.route["path"].insert(0, current.road.u)
            self.route.update(self.graph().describe(edges))
            self.route["path_length"] = len(edges)
            self.occupied = None

    def reopen(self, identifier):
        if identifier not in self.data.edges:
            raise ValueError("Choose a cached road segment.")
        corridor = self.data.edges[identifier].road.corridor
        closes = self.scenario.conditions.closures
        active = [key for key in closes if self.data.edges[key].road.corridor == corridor]
        if not active:
            return
        self.scenario.conditions.closures = [key for key in closes if key not in active]
        recovering = self.status == "unreachable" and self.unit is not None
        self.road_change = {
            "name": self.data.edges[identifier].road.name or "Unnamed road",
            "affected": recovering,
            "reopened": True,
        }
        if not recovering:
            self.replan = None
        self.add_event("reopened", "The simulated road closure was removed.")
        if recovering:
            before = self.remaining()
            self.replan_count += 1
            self.replan_from_position()
            self.replan = {
                "previous": before,
                "replacement": self.remaining(),
                "distance_delta_m": None,
                "time_delta_s": None,
            }
            if self.route and self.route["path"]:
                self.status = "held"
                self.add_event("replan", "An open route is now available. Resume when ready.")

    def remaining(self):
        remaining = self.route["edge_ids"][self.edge_index :] if self.route else []
        graph = self.graph()
        values = graph.describe(remaining)
        if remaining:
            segment = self.data.edges[remaining[0]]
            completed = self.offset / segment.meters
            values["distance_m"] = max(0, round(values["distance_m"] - self.offset, 2))
            values["travel_seconds"] = max(
                0, round(values["travel_seconds"] - completed * graph.travel_time(segment), 2)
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

    def tick(self, seconds, may_enter=None):
        if self.status != "moving" or not self.route:
            return
        self.revision += 1
        remaining = seconds
        while remaining > 0 and self.status == "moving":
            if self.edge_index == len(self.route["edge_ids"]):
                if self.phase == "response" and self.incident.transport:
                    self.phase = "transport"
                    self.goal = facility_access(self.scenario.region)[self.scenario.facility][0]
                    self.add_event(
                        "pickup",
                        "Reached the emergency. Simulated pickup complete; planning transport to the mapped hospital access point.",
                    )
                    self.plan()
                else:
                    self.finish()
                continue
            segment = self.data.edges[self.route["edge_ids"][self.edge_index]]
            # A single tick may cross several edges. Never rely solely on a cached plan.
            graph = self.graph()
            if not graph.allows(segment):
                self.status = "unreachable"
                self.add_event("blocked", "Road unavailable. Holding at the current position.")
                return
            if not self.offset and may_enter and not may_enter(segment.road.corridor):
                return
            velocity = segment.meters / graph.travel_time(segment)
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

    def finish(self):
        self.status = "complete"
        self.add_event(
            "arrival",
            "Simulated hospital transport complete."
            if self.phase == "transport"
            else "Reached the emergency. Simulated on-site response complete.",
        )

    def current_corridor(self):
        edges = self.route["edge_ids"] if self.route else ()
        return (
            self.data.edges[edges[self.edge_index]].road.corridor
            if self.edge_index < len(edges)
            else None
        )

    def current_road(self):
        edges = self.route["edge_ids"] if self.route else ()
        return self.data.edges[edges[self.edge_index]].road.name if self.edge_index < len(edges) else ""

    def snapshot(self, trace=False):
        route = self.route
        if route and not trace:
            route = {key: value for key, value in route.items() if key != "trace"}
        return {
            "region": self.scenario.region,
            "status": self.status,
            "phase": self.phase,
            "speed": getattr(self, "speed", 1),
            "destination": self.goal,
            "current_road": self.current_road(),
            "algorithm": self.algorithm,
            "incident": self.incident.id,
            "incident_node": self.incident.node,
            "hospital_name": self.data.facilities[self.scenario.facility].name
            if self.incident.transport
            else None,
            "estimated_travel_s": sum(self.leg_estimates.values()) if self.leg_estimates else None,
            "replan_count": self.replan_count,
            "road_change": self.road_change,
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


class FleetMission:
    """Bound concurrent responders, holding a vehicle before an occupied road segment."""

    def __init__(self, scenario, algorithm, objective):
        self.scenario, self.algorithm, self.objective = scenario, algorithm, objective
        self.allocation = allocate(scenario)
        self.members = [Mission(scenario.model_copy(deep=True), algorithm, objective, self.allocation)]
        assigned = {self.members[0].unit.id} if self.members[0].unit else set()
        self.queued = []
        for incident in scenario.emergencies[1:]:
            unit = self.allocation["assignments"].get(incident.id)
            if unit in assigned:
                self.queued.append(incident.id)
            elif unit:
                member = Mission(
                    scenario.model_copy(deep=True),
                    algorithm,
                    objective,
                    self.allocation,
                    incident_id=incident.id,
                )
                self.members.append(member)
                assigned.add(unit)
        self.speed = 1
        self.reported = False

    @property
    def status(self):
        statuses = {member.status for member in self.members}
        for status in ("moving", "held", "paused", "ready", "unreachable"):
            if status in statuses:
                return status
        return self.members[0].status

    @property
    def revision(self):
        return sum(member.revision for member in self.members) + int(2 * self.speed)

    def tick(self, seconds):
        for member in self.members:

            def may_enter(corridor, member=member):
                return all(
                    other is member or not other.offset or other.current_corridor() != corridor
                    for other in self.members
                )

            member.tick(seconds, may_enter)

    def control(self, action):
        handled = False
        for member in self.members:
            try:
                member.control(action)
                handled = True
            except ValueError:
                continue
        if not handled:
            raise ValueError(f"No vehicle can {action} from its current state.")

    def close(self, edge):
        for member in self.members:
            member.close(edge)
        self.scenario.conditions.closures = self.members[0].scenario.conditions.closures.copy()

    def reopen(self, edge):
        for member in self.members:
            member.reopen(edge)
        self.scenario.conditions.closures = self.members[0].scenario.conditions.closures.copy()

    def snapshot(self, trace=False):
        primary = self.members[0].snapshot(trace)
        primary.update(
            status=self.status,
            speed=self.speed,
            fleet=[member.snapshot() for member in self.members],
            queued=self.queued,
        )
        return primary

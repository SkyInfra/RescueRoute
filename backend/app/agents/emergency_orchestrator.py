"""Coordinate educational analysis, dispatch decisions and authoritative simulated movement."""

from collections import deque
from datetime import UTC, datetime
from time import perf_counter
from typing import Literal
from uuid import uuid4

from pydantic import Field, model_validator

from ..algorithms.common import checkpoint
from ..geography.mission import Mission
from ..geography.network import EdgeId, Position, dataset
from ..geography.registry import CITIES, Region
from ..geography.road_snap import RoadSnap, with_snaps
from ..geography.scenario import Category, Conditions, Emergency, facility_access
from ..models import Input
from .dispatch_policy import allocate_resources, analyze, dispatch_graph, roster, select_hospital
from .dispatch_routing import compare_routes
from .response_rules import ROAD_LIMITS


class EmergencyReport(Input):
    region: Region = "park-road"
    city: str | None = Field(default=None, max_length=20)
    position: Position | None = None
    road_hint: EdgeId | None = None
    category: Category = "medical"
    details: str = Field(default="", max_length=400)
    people: int | None = Field(default=None, ge=1, le=12)
    injured: bool | None = None
    active_fire: bool | None = None
    trapped: bool | None = None
    flooded: bool | None = None
    closed_edges: list[EdgeId] = Field(default_factory=list, max_length=25)
    condition: Literal["clear", "trapped", "danger", "hazard"] = "clear"
    on_site: bool = False
    demonstration: bool = False
    execution_mode: Literal["operational", "demonstration"] = "operational"

    @model_validator(mode="after")
    def check_city(self):
        if self.city and (self.city not in CITIES or CITIES[self.city][1] != self.region):
            raise ValueError("The selected city is outside the active routing region.")
        return self

    def city_center(self):
        return CITIES[self.city][2] if self.city else None


def reaches(graph, starts, destinations):
    """Check directed connectivity independently of search evidence or resource reservation."""
    seen = {node for node in starts if graph.contains(node)}
    pending = deque(seen)
    while pending:
        checkpoint()
        node = pending.popleft()
        if node in destinations:
            return True
        for neighbor, _, _ in graph.outgoing(node):
            if neighbor not in seen:
                seen.add(neighbor)
                pending.append(neighbor)
    return False


def snap_emergency(report, positions=None, *, validate_access=True):
    if report.position is None:
        return None
    base = dataset(report.region)
    conditions = Conditions(closures=report.closed_edges)
    graph = conditions.network("time", report.region, data=base)
    _, _, analysis = analyze(report, next(iter(base.nodes)), "reported_incident")
    tasks = analysis["tasks"].values()
    restrictions = tuple(ROAD_LIMITS.get(task["vehicle_type"], ()) for task in tasks) or ((),)
    # Prefer a common arrival point both teams can legally reach, when one is nearby.
    # If only one capability can approach the location, allow a truthful partial response.
    try:
        snap = base.road_locator.project(
            report.position, graph.closed, (set().union(*restrictions),), report.road_hint
        )
    except ValueError:
        if len(restrictions) == 1:
            raise
        snap = base.road_locator.project(report.position, graph.closed, restrictions, report.road_hint)
    if not validate_access:
        return snap
    scenario = roster(report.region, report.city_center())
    positions = positions or {}
    data = with_snaps(base, [snap, *positions.values()])
    for unit in scenario.units:
        origin = positions.get(unit.id, unit.node)
        unit.node = origin.node if isinstance(origin, RoadSnap) else origin
    if not tasks:
        tasks = ({"vehicle_type": None, "transport": False},)
    for task in tasks:
        kind = task["vehicle_type"]
        graph = conditions.network("time", report.region, ROAD_LIMITS.get(kind, ()), data=data)
        starts = [unit.node for unit in scenario.units if kind is None or unit.kind == kind]
        if not reaches(graph, starts, {snap.node}):
            continue
        if task["transport"]:
            access = facility_access(report.region)
            hospitals = {
                access[key][0]
                for key, facility in data.facilities.items()
                if key in access and facility.kind == "hospital" and facility.name
            }
            if hospitals and not reaches(graph, [snap.node], hospitals):
                continue
        return snap
    raise ValueError(
        "The selected road has no open directed connection for the required responders or hospital "
        "transport. Choose a nearby connected road."
    )


class AutonomousMission(Mission):
    """Inherit geographical movement and substitute autonomous route decisions."""

    def __init__(self, scenario, incident, objective, allocation, dispatch, capability="medical"):
        self.dispatch = dispatch
        self.capability = capability
        self.incident = incident
        self.hospital = dispatch.hospital if incident.transport else None
        self.stages = {}
        self.replans = []
        self.response_distance = None
        self.operator_paused = False
        self.pending_comparison = None
        self.speed = 1
        super().__init__(scenario, "astar", objective, allocation, incident.id, data=dispatch.data)
        if self.status == "ready":
            self.control("start")
            dispatch.event(
                "Mission monitoring",
                "Python road following",
                "The selected simulated vehicle was dispatched automatically.",
                inputs={"origin": self.node, "goal": self.goal, "capability": capability},
                selected=self.unit.id,
            )

    def graph(self):
        return dispatch_graph(self.scenario, self.objective, self.incident.vehicle_type, data=self.data)

    def finish(self):
        if self.capability == "medical" or self.phase == "transport":
            super().finish()
            return
        operation = {
            "firefighting": "firefighting response",
            "extrication": "specialized rescue operation",
            "water_rescue": "water rescue operation",
        }[self.capability]
        self.add_event("arrival", "Arrived at the mapped emergency location.")
        self.phase = self.capability
        self.add_event("on_site_response", f"Simulated {operation} recorded at the scene.")
        self.status = "complete"
        self.add_event("complete", f"Simulated {operation} complete.")

    def present(self, comparison):
        # Pause inside plan(), before the movement loop spends any time on the next leg.
        if self.dispatch.report.execution_mode == "demonstration" and comparison:
            self.pending_comparison = comparison["id"]
            if comparison["selected"]:
                self.status = "paused"

    def release(self):
        self.pending_comparison = None
        if self.status == "paused" and not self.operator_paused:
            self.control("start")
            self.dispatch.event(
                "Mission monitoring",
                "Python road following",
                "Route presentation complete. Movement authorized.",
                selected=self.unit.id,
            )

    def control(self, action):
        if action == "start" and self.pending_comparison:
            raise ValueError("Finish the route presentation before dispatch.")
        if action == "stop":
            self.pending_comparison = None
        super().control(action)
        if action in {"pause", "start"}:
            self.operator_paused = action == "pause"

    def select_transport(self):
        hospital, evidence = select_hospital(self.scenario, self.incident, data=self.data)
        self.dispatch.event(
            "Hospital selection",
            "Python knowledge base + uniform-cost traversal",
            evidence["reason"],
            inputs={"incident": self.incident.id, "revalidation": True},
            selected=hospital,
            output=evidence,
            status="complete" if hospital else "failed",
        )
        self.hospital = self.dispatch.hospital = hospital
        if hospital:
            self.scenario.facility = hospital["id"]
            self.goal = hospital["node"]
        return bool(hospital)

    def evaluate(self, start, kind="stage", prefix=None):
        graph = self.graph()
        context = {
            "phase": self.phase,
            "kind": kind,
            "vehicle": self.unit.id,
            "capability": self.capability,
            "restricted_highways": ROAD_LIMITS.get(self.unit.kind, ()),
            "position": self.position,
            "prefix_edge": prefix.road.id if prefix else None,
            "dataset_version": self.data.extract.metadata.get("version", "v4-park-road"),
        }
        comparison = (
            compare_routes(
                graph,
                start,
                self.goal,
                self.objective,
                budget=0.45 if len(self.dispatch.analysis["tasks"]) > 1 else 0.65,
                progress=lambda update: self.dispatch.progress("comparing", update | context),
            )
            | context
        )
        self.dispatch.progress("selecting_route", comparison)
        self.dispatch.event(
            "Route planning",
            "BFS, DFS, IDS, UCS and A*",
            comparison["reason"],
            inputs={
                "stage": self.phase,
                "vehicle": self.unit.id,
                "start": start,
                "goal": self.goal,
                "conditions": self.scenario.conditions.model_dump(),
                "objective": self.objective,
                "dataset_version": comparison["dataset_version"],
            },
            candidates=[
                {"algorithm": row["algorithm"], "status": row["status"], "cost": row["path_cost"]}
                for row in comparison["routes"]
            ],
            selected=(comparison["selected"] or {}).get("algorithm"),
            status="complete" if comparison["selected"] else "failed",
        )
        return comparison

    def plan(self, origin=None):
        if self.phase == "transport":
            self.response_distance = self.traversed
            self.dispatch.progress("revalidating_hospital")
        transport_available = self.phase != "transport" or self.select_transport()
        comparison = self.evaluate(origin or self.node) if transport_available else None
        if comparison:
            self.stages[self.phase] = comparison
        route = comparison and comparison["selected"]
        self.edge_index = 0
        self.route = route
        self.present(comparison)
        if not route:
            self.status = "unreachable"
            self.add_event("unreachable", "No eligible destination or valid open route is available.")
            return
        self.algorithm = route["algorithm"]
        self.leg_estimates.setdefault(self.phase, route["travel_seconds"])
        self.dispatch.progress("dispatching" if self.phase == "response" else "transporting", comparison)
        self.add_event(
            "route", f"{self.algorithm.upper()} selected {route['path_length']} road segments."
        )

    def disrupt(self, identifier, kind, *, registered=False):
        if self.status not in {"moving", "paused", "unreachable"}:
            raise ValueError("Only an active simulation can receive a road disruption.")
        if identifier not in self.data.edges:
            raise ValueError("Choose a road segment from this routing region.")
        identifier = self.data.edges[identifier].parent_id or identifier
        road = self.data.edges[identifier].road
        conditions = self.scenario.conditions
        previous_algorithm = self.algorithm
        old = self.remaining()
        old_edges = old["edge_ids"]
        same_corridor = lambda key: self.data.edges[key].road.corridor == road.corridor
        if kind == "close":
            if not registered:
                if any(map(same_corridor, conditions.closures)):
                    return
                if len(conditions.closures) >= 100:
                    raise ValueError("The simulation already has 100 closures.")
                conditions.closures.append(identifier)
        elif kind == "reopen":
            conditions.closures = [key for key in conditions.closures if not same_corridor(key)]
        elif kind == "heavy":
            if len(conditions.traffic) >= 100 and identifier not in conditions.traffic:
                raise ValueError("The simulation already has 100 traffic changes.")
            conditions.traffic[identifier] = "heavy"
        else:
            conditions.traffic = {
                key: value for key, value in conditions.traffic.items() if not same_corridor(key)
            }
        affected = any(map(same_corridor, old_edges))
        if self.status == "unreachable":
            affected = kind == "reopen" and (self.replan is not None or self.route is not None)
        name = road.name or identifier
        self.road_change = {
            "name": name,
            "corridor": road.corridor,
            "affected": affected,
            "reopened": kind == "reopen",
        }
        self.dispatch.event(
            "Mission monitoring",
            "Road corridor intersection",
            f"{name} {'affects' if affected else 'is outside'} the remaining route.",
            inputs={"road": identifier, "disruption": kind, "vehicle": self.unit.id},
        )
        if not affected:
            return
        started = perf_counter()
        self.dispatch.progress("replanning")
        comparison = None
        self.previous = old_edges
        self.replan_count += 1
        current = self.data.edges[old_edges[0]] if old_edges and self.offset else None
        if current and current.road.corridor in self.graph().closed:
            self.status = "unreachable"
            reason = "The vehicle is on the closed segment. It is held at its current position until the segment reopens."
            replacement = None
        elif self.phase == "transport" and self.hospital is None and not self.select_transport():
            reason = "No currently eligible mapped hospital can be reached."
            replacement = None
        else:
            comparison = self.evaluate(current.road.v if current else self.node, "replan", current)
            selected = comparison["selected"]
            if selected:
                if current:
                    edges = [current.road.id, *selected["edge_ids"]]
                    selected = {
                        **selected,
                        **self.graph().describe(edges),
                        "path": [current.road.u, *selected["path"]],
                        "path_length": len(edges),
                    }
                self.route = selected
                self.edge_index = 0
                self.algorithm = selected["algorithm"]
                self.status = "paused" if self.operator_paused else "moving"
                replacement = self.remaining()
            else:
                self.status = "unreachable"
                replacement = None
            reason = comparison["reason"]
        self.pending_comparison = None
        self.present(comparison)
        self.replan = {
            "previous_algorithm": previous_algorithm,
            "new_algorithm": self.algorithm if replacement else None,
            "previous": old,
            "replacement": replacement,
            "distance_delta_m": round(replacement["distance_m"] - old["distance_m"], 2)
            if replacement
            else None,
            "time_delta_s": round(replacement["travel_seconds"] - old["travel_seconds"], 2)
            if replacement
            else None,
            "compute_ms": (perf_counter() - started) * 1000,
        }
        self.replans.append(
            {
                "phase": self.phase,
                "edge": identifier,
                "reason": reason,
                "comparison": comparison,
                **self.replan,
            }
        )
        self.dispatch.event(
            "Mission monitoring",
            "Automatic route comparison",
            reason,
            inputs={"road": identifier, "vehicle": self.unit.id},
            selected=self.algorithm if replacement else None,
            output=self.replan,
            status="complete" if replacement else "held",
        )
        self.add_event("replan", reason)


class Dispatch:
    def __init__(self, report, location=None):
        self.id = uuid4().hex
        self.report = report
        self.location = location
        self.data = None
        self.geometry = None
        self.timeline = []
        self.event_number = 0
        self.status = "analyzing"
        self.error = None
        self.mission = None
        self.responders = []
        self.missing = []
        self.hospital = None
        self.allocation = None
        self.analysis = None
        self.demo_closures = set()
        self.scenario = None
        self.batch = None
        self.batch_unit = None
        self.persisted = False
        self.on_progress = None
        self.last_comparison = None
        self.event(
            "Emergency analysis",
            "Intake",
            "The simulated report was accepted.",
            inputs=report.model_dump(mode="json"),
        )

    def event(
        self,
        agent,
        algorithm,
        reason,
        *,
        inputs=None,
        candidates=None,
        selected=None,
        output=None,
        status="complete",
    ):
        self.event_number += 1
        self.timeline.append(
            {
                "id": self.event_number,
                "timestamp": datetime.now(UTC).isoformat(),
                "agent": agent,
                "algorithm": algorithm,
                "reason": reason,
                "inputs": inputs,
                "candidates": candidates,
                "selected": selected,
                "rejected": [row for row in candidates or [] if row.get("status") != "found"],
                "output": output,
                "status": status,
            }
        )

    def progress(self, stage, comparison=None):
        if comparison:
            self.last_comparison = comparison
        if self.on_progress:
            self.on_progress(stage, comparison)

    def prepare(self, reserved, positions):
        report = self.report
        self.location = self.location or snap_emergency(report, validate_access=False)
        self.data = with_snaps(dataset(report.region), [self.location, *positions.values()])
        self.geometry = self.data.geometry() if hasattr(self.data, "geometry") else None
        scenario = roster(report.region, report.city_center())
        for unit in scenario.units:
            origin = positions.get(unit.id, unit.node)
            unit.node = origin.node if isinstance(origin, RoadSnap) else origin
            if self.batch_unit and unit.id != self.batch_unit:
                unit.available = False
        default_node = scenario.emergencies[0 if report.demonstration else 1].node
        node = self.location.node if self.location else default_node
        scenario.conditions.closures = list(dict.fromkeys(report.closed_edges))
        scenario.conditions.network("time", report.region, data=self.data)
        incident, objective, self.analysis = analyze(
            report, node, "reported_incident", verify_logic=True
        )
        self.scenario = scenario
        self.event(
            "Emergency analysis",
            "Forward chaining, backward chaining and Python knowledge base",
            "Educational rules compared the reported observations and derived response capabilities.",
            inputs={"facts": self.analysis["facts"]},
            selected=self.analysis["tasks"],
            output=self.analysis,
        )
        if not incident:
            self.fail(
                "Report the emergency category or an observed injury, fire, entrapment or flood.",
                "needs_information",
            )
            return
        tasks = {name: Emergency.model_validate(value) for name, value in self.analysis["tasks"].items()}
        scenario.emergencies = list(tasks.values())
        transport = next((task for task in tasks.values() if task.transport), None)
        if transport:
            self.progress("selecting_hospital")
            self.hospital, evidence = select_hospital(scenario, transport, data=self.data)
            self.event(
                "Hospital selection",
                "Python knowledge base + uniform-cost traversal",
                evidence["reason"],
                inputs={"incident": transport.id, "stage": "response"},
                selected=self.hospital,
                output=evidence,
                status="complete" if self.hospital else "failed",
            )
            if self.hospital:
                scenario.facility = self.hospital["id"]
        self.progress("allocating_resources")
        self.allocation = allocate_resources(scenario, tasks, reserved, self.hospital, data=self.data)
        permissions = self.allocation["assignments"]
        self.missing = self.allocation["missing_capabilities"][:]
        self.event(
            "Resource allocation",
            "Constraint satisfaction",
            "Maximize covered capabilities, then choose a compatible assignment with the lowest combined response time.",
            inputs={"reserved": sorted(reserved)},
            selected=permissions,
            output=self.allocation,
            status="complete" if not self.missing else "partial",
        )
        if not permissions:
            if transport and not self.hospital and len(tasks) == 1:
                raise ValueError("No mapped hospital meets the simulated transport constraints.")
            raise ValueError(
                "No available simulated vehicle meets the requirements. Inspect the allocation rejections."
            )
        for capability, task in tasks.items():
            if task.id not in permissions:
                continue
            member = AutonomousMission(
                scenario.model_copy(deep=True),
                task,
                objective,
                self.allocation,
                self,
                capability,
            )
            if member.status == "unreachable":
                self.missing.append(capability)
            else:
                self.responders.append(member)
        self.mission = next(iter(self.responders), None)
        self.status = self.simulation_status()
        if not self.mission:
            self.fail("No selected responder found a route within the planning bounds.")

    def simulation_status(self):
        states = {member.status for member in self.responders}
        for state in ("moving", "paused", "unreachable"):
            if state in states:
                return state
        if "stopped" in states:
            return "stopped"
        if self.missing or "failed" in states:
            return "partial" if "complete" in states else "failed"
        return "complete" if states == {"complete"} else "failed"

    def tick(self):
        for member in self.responders:
            if member.status != "moving":
                continue
            try:

                def may_enter(corridor, responder=member):
                    return all(
                        other is responder or not other.offset or other.current_corridor() != corridor
                        for other in self.responders
                    )

                member.tick(1.2 * member.speed, may_enter)
            except (OSError, ValueError, RuntimeError) as error:
                member.status = "failed"
                member.add_event("failed", str(error))
                self.missing.append(member.capability)
            if member.status == "complete":
                self.event(
                    "Mission monitoring",
                    "Python road following",
                    "The simulated vehicle completed its assigned response.",
                    selected=member.unit.id,
                    output={
                        "capability": member.capability,
                        "distance_m": round(member.traversed, 2),
                        "simulation_seconds": round(member.total, 2),
                    },
                )

    def demo_disruption(self, vehicle, action):
        if action == "restore":
            if not self.demo_closures:
                raise ValueError("No demonstration roadblocks to restore.")
            for edge in sorted(self.demo_closures):
                self.disrupt(edge, "reopen")
            return
        member = next((item for item in self.responders if item.unit.id == vehicle), None)
        if not member or member.status not in {"moving", "paused"}:
            raise ValueError("Select a moving or paused responder.")
        graph = member.graph()
        edges = member.data.edges
        route = member.remaining()["edge_ids"]
        # Keep the occupied segment open and avoid disrupting a teammate's route.
        protected = {
            edges[key].road.corridor
            for other in self.responders
            if other != member
            for key in other.remaining()["edge_ids"]
        }
        if route:
            protected.add(edges[route[0]].road.corridor)
        if member.route:
            protected.update(
                edges[key].road.corridor for key in member.route["edge_ids"][: member.edge_index]
            )
        for key in reversed(route[1:13]):
            edge = edges[key]
            corridor = edge.road.corridor
            if corridor in protected or not graph.allows(edge):
                continue
            # Probe the same directed graph without mutating live road conditions.
            probe = member.data.view(
                graph.objective,
                graph.closed | {corridor},
                graph.penalties,
                graph.traffic,
                graph.restricted,
            )
            start = edges[route[0]].road.v
            if reaches(probe, [start], {member.goal}):
                identifier = edge.parent_id or key
                self.disrupt(identifier, "close")
                self.demo_closures.add(identifier)
                return
        raise ValueError("No separate road ahead with a verified detour in the next 12 segments.")

    def disrupt(self, edge, action):
        if edge not in self.data.edges:
            raise ValueError("Choose a road segment from this routing region.")
        corridor = self.data.edges[edge].road.corridor
        if action == "reopen":
            self.demo_closures = {
                key for key in self.demo_closures if self.data.edges[key].road.corridor != corridor
            }
        active = [
            member for member in self.responders if member.status in {"moving", "paused", "unreachable"}
        ]
        if action == "close":
            # Register on every responder before the first potentially time-limited search.
            active = [member for member in active if corridor not in member.graph().closed]
            if any(len(member.scenario.conditions.closures) >= 100 for member in active):
                raise ValueError("The simulation already has 100 closures.")
            for member in active:
                member.scenario.conditions.closures.append(self.data.edges[edge].parent_id or edge)
        for member in active:
            member.disrupt(edge, action, registered=action == "close")

    def control(self, action, speed=None):
        handled = False
        for member in self.responders:
            if action == "speed":
                member.speed = speed
            elif action == "stop" and member.status in {"complete", "failed"}:
                continue
            else:
                try:
                    member.control(action)
                except ValueError:
                    continue
            handled = True
        if not handled:
            raise ValueError(f"No active vehicle can {action} in the current mission state.")

    def fail(self, explanation, status="failed"):
        self.status, self.error = status, explanation
        for member in self.responders:
            if member.status in {"moving", "paused", "unreachable"}:
                member.control("stop")
        if self.last_comparison:
            self.last_comparison = self.last_comparison | {
                "routes": [
                    {**row, "status": status, "termination": explanation}
                    if row["status"] in {"waiting", "computing"}
                    else row
                    for row in self.last_comparison["routes"]
                ]
            }
        self.event("Mission monitoring", "Execution supervision", explanation, status=status)

    @staticmethod
    def responder_view(member):
        motion = member.snapshot()
        if member.status == "unreachable":
            # Keep the occupied edge internally for recovery, never advertise it as navigable.
            motion["route"] = None
            motion["remaining"] = member.graph().describe([])
        motion["pending_comparison"] = member.pending_comparison
        motion["closures"] = motion["closures"].copy()
        motion["hospital_name"] = member.hospital["name"] if member.hospital else None
        response = member.response_distance
        return {
            "id": member.unit.id,
            "type": member.unit.kind,
            "capability": member.capability,
            "equipment": member.unit.equipment,
            "capacity": member.unit.capacity,
            "restricted_highways": ROAD_LIMITS.get(member.unit.kind, ()),
            "station": member.unit.station,
            "simulated_roster": True,
            "stages": member.stages.copy(),
            "replans": member.replans[:],
            "hospital": member.hospital,
            "motion": motion,
            "leg_distance_m": (
                {"response": round(response, 2), "transport": round(member.traversed - response, 2)}
                if response is not None
                else {"response": round(member.traversed, 2)}
            ),
        }

    def snapshot(self):
        responders = [self.responder_view(member) for member in self.responders]
        primary = responders[0] if responders else {}
        return {
            "id": self.id,
            "demo_closures": sorted(self.demo_closures),
            "report": self.report.model_dump(mode="json"),
            "location_snap": self.location.display() if self.location else None,
            "routing_geometry": self.geometry,
            "status": self.status,
            "error": self.error,
            "analysis": self.analysis,
            "allocation": self.allocation,
            "hospital": self.hospital,
            "timeline": self.timeline[:],
            "responders": responders,
            "missing_capabilities": self.missing[:],
            "stages": primary.get("stages", {}),
            "replans": primary.get("replans", []),
            "last_comparison": self.last_comparison,
            "incident_position": (
                self.mission.data.nodes[self.mission.incident.node]
                if self.mission
                else (self.location.position if self.location else None)
            ),
            "leg_distance_m": primary.get("leg_distance_m", {}),
            "motion": primary.get("motion"),
            "batch": self.batch,
        }

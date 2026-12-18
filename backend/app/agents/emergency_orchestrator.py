"""Coordinate educational analysis, dispatch decisions and authoritative simulated movement."""

from datetime import UTC, datetime
from time import perf_counter
from typing import Literal
from uuid import uuid4

from pydantic import Field, model_validator

from ..geography.mission import Mission
from ..geography.network import Position, dataset
from ..geography.registry import CITIES, Region
from ..geography.scenario import Category
from ..models import Input
from .dispatch_policy import allocate_unit, analyze, roster, select_hospital
from .dispatch_routing import compare_routes


class EmergencyReport(Input):
    region: Region = "park-road"
    city: str | None = Field(default=None, max_length=20)
    position: Position | None = None
    category: Category = "medical"
    details: str = Field(default="", max_length=400)
    people: int = Field(default=1, ge=1, le=12)
    condition: Literal["clear", "trapped", "danger", "hazard"] = "clear"
    on_site: bool = False
    demonstration: bool = False

    @model_validator(mode="after")
    def check_city(self):
        if self.city and (self.city not in CITIES or CITIES[self.city][1] != self.region):
            raise ValueError("The selected city is outside the active routing region.")
        return self

    def city_center(self):
        return CITIES[self.city][2] if self.city else None


class AutonomousMission(Mission):
    """Inherit geographical movement and substitute autonomous route decisions."""

    def __init__(self, scenario, incident, objective, allocation, dispatch):
        self.dispatch = dispatch
        self.incident = incident
        self.hospital = dispatch.hospital
        self.stages = {}
        self.replans = []
        self.response_distance = None
        self.operator_paused = False
        super().__init__(scenario, "astar", objective, allocation, incident.id)
        if self.status == "ready":
            self.speed = 1
            self.control("start")
            dispatch.event(
                "Mission monitoring",
                "Python road following",
                "The selected simulated vehicle was dispatched automatically.",
                inputs={"origin": self.node, "goal": self.goal},
                selected=self.unit.id,
            )

    def control(self, action):
        super().control(action)
        if action in {"pause", "start"}:
            self.operator_paused = action == "pause"

    def select_transport(self):
        hospital, evidence = select_hospital(self.scenario, self.incident)
        self.dispatch.event(
            "Hospital selection",
            "SWI-Prolog + uniform-cost traversal",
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

    def disrupt(self, identifier, kind):
        if self.status not in {"moving", "paused", "unreachable"}:
            raise ValueError("Only an active simulation can receive a road disruption.")
        if identifier not in self.data.edges:
            raise ValueError("Choose a road segment from this routing region.")
        road = self.data.edges[identifier].road
        conditions = self.scenario.conditions
        old = self.remaining()
        old_edges = old["edge_ids"]
        same_corridor = lambda key: self.data.edges[key].road.corridor == road.corridor
        if kind == "close":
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
        affected = any(map(same_corridor, old_edges)) or self.status == "unreachable"
        name = road.name or identifier
        self.road_change = {"name": name, "affected": affected, "reopened": kind == "reopen"}
        self.dispatch.event(
            "Mission monitoring",
            "Road corridor intersection",
            f"{name} {'affects' if affected else 'is outside'} the remaining route.",
            inputs={"road": identifier, "disruption": kind},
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
        self.replan = {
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
            inputs={"road": identifier},
            selected=self.algorithm if replacement else None,
            output=self.replan,
            status="complete" if replacement else "held",
        )
        self.add_event("replan", reason)


class Dispatch:
    def __init__(self, report):
        self.id = uuid4().hex
        self.report = report
        self.timeline = []
        self.event_number = 0
        self.status = "analyzing"
        self.error = None
        self.mission = None
        self.hospital = None
        self.allocation = None
        self.analysis = None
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
        data = dataset(report.region)
        scenario = roster(report.region, report.city_center())
        for unit in scenario.units:
            unit.node = positions.get(unit.id, unit.node)
            if self.batch_unit and unit.id != self.batch_unit:
                unit.available = False
        default_node = scenario.emergencies[0 if report.demonstration else 1].node
        node = data.snap(report.position, 250)[0] if report.position else default_node
        incident, objective, self.analysis = analyze(report, node, "reported_incident")
        scenario.emergencies = [incident]
        self.scenario = scenario
        self.event(
            "Emergency analysis",
            "Forward and backward chaining",
            "Educational rules derived priority, equipment, vehicle type and routing objective.",
            inputs={"facts": self.analysis["facts"]},
            selected=self.analysis["requirements"],
            output=self.analysis,
        )
        self.progress("selecting_hospital" if incident.transport else "selecting_ambulance")
        if incident.transport:
            self.hospital, evidence = select_hospital(scenario, incident)
            self.event(
                "Hospital selection",
                "SWI-Prolog + uniform-cost traversal",
                evidence["reason"],
                inputs={"incident": incident.id, "stage": "response"},
                selected=self.hospital,
                output=evidence,
                status="complete" if self.hospital else "failed",
            )
            if not self.hospital:
                raise ValueError("No mapped hospital meets the simulated transport constraints.")
            scenario.facility = self.hospital["id"]
        self.progress("selecting_ambulance")
        self.allocation = allocate_unit(scenario, incident, reserved, self.hospital)
        unit = self.allocation["assignments"].get(incident.id)
        self.event(
            "Resource allocation",
            "Constraint satisfaction",
            "Eligible units were ordered by estimated mission time, then by stable vehicle ID.",
            inputs={"reserved": sorted(reserved)},
            selected=unit,
            output=self.allocation,
            status="complete" if unit else "failed",
        )
        if not unit:
            raise ValueError(
                "No available simulated vehicle meets the requirements. Inspect the allocation rejections."
            )
        self.mission = AutonomousMission(scenario, incident, objective, self.allocation, self)
        self.status = self.mission.status

    def fail(self, explanation, status="failed"):
        self.status, self.error = status, explanation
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

    def snapshot(self):
        mission = self.mission
        motion = mission.snapshot() if mission else None
        if motion:
            motion["closures"] = motion["closures"].copy()
            motion["hospital_name"] = self.hospital["name"] if self.hospital else None
        return {
            "id": self.id,
            "report": self.report.model_dump(mode="json"),
            "status": self.status,
            "error": self.error,
            "analysis": self.analysis,
            "allocation": self.allocation,
            "hospital": self.hospital,
            "timeline": self.timeline[:],
            "stages": mission.stages.copy() if mission else {},
            "replans": mission.replans[:] if mission else [],
            "last_comparison": self.last_comparison,
            "incident_position": mission.data.nodes[mission.incident.node] if mission else None,
            "leg_distance_m": (
                {
                    "response": round(mission.response_distance, 2),
                    "transport": round(mission.traversed - mission.response_distance, 2),
                }
                if mission and mission.response_distance is not None
                else {"response": round(mission.traversed, 2)}
                if mission
                else {}
            ),
            "motion": motion,
            "batch": self.batch,
        }

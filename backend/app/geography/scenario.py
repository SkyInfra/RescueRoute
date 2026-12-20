"""Typed simulated inputs, geographic dispatch and route-order optimization."""

from functools import lru_cache
from itertools import permutations
from time import perf_counter
from typing import Annotated, Literal
from uuid import UUID, uuid4

from pydantic import Field, StringConstraints, model_validator

from ..algorithms.common import Trace
from ..algorithms.csp import assign_domains
from ..algorithms.genetic_algorithm import genetic_algorithm
from ..algorithms.hill_climbing import hill_climbing
from ..algorithms.search import search
from ..expert_system.backward_chaining import backward_chaining
from ..expert_system.forward_chaining import forward_chaining
from ..knowledge_base.prolog_bridge import execute
from ..models import Algorithm, Equipment, Input, Severity
from .network import EdgeId, Node, Objective, dataset, degrees_distance
from .registry import COVERAGE, DEFAULT_REGION, Region

Label = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{0,23}$")]
Kind = Literal["ambulance", "firetruck", "rescue"]
Category = Literal[
    "accident",
    "medical",
    "fire",
    "vehicle_fire",
    "collapse",
    "flood",
    "multiple",
    "infrastructure",
    "industrial",
    "unknown",
]


class Emergency(Input):
    id: Label
    node: Node
    category: Category = "accident"
    severity: Severity = "critical"
    equipment: Equipment = "medical"
    vehicle_type: Kind = "ambulance"
    people: int = Field(default=1, ge=1, le=12)
    transport: bool = True

    @property
    def hospital(self):
        return self.transport


class Resource(Input):
    id: Label
    node: Node
    kind: Kind
    equipment: list[Equipment] = Field(max_length=4)
    available: bool = True
    capacity: int = Field(default=2, ge=1, le=12)
    fuel: float = Field(default=3600, gt=0, le=7200)
    station: str | None = Field(default=None, max_length=200)


class Conditions(Input):
    closures: list[EdgeId] = Field(default_factory=list, max_length=100)
    hazards: dict[EdgeId, Annotated[int, Field(ge=0, le=1800)]] = Field(
        default_factory=dict, max_length=100
    )

    traffic: dict[EdgeId, Literal["moderate", "heavy", "construction"]] = Field(
        default_factory=dict, max_length=100
    )

    def network(
        self, objective: Objective, region: Region = DEFAULT_REGION, restricted=(), *, data=None
    ):
        data = data or dataset(region)
        for key in (*self.closures, *self.hazards, *self.traffic):
            if key not in data.edges:
                raise ValueError("One of the road segments is outside the cached network.")
        penalties = {}
        for key, seconds in self.hazards.items():
            corridor = data.edges[key].road.corridor
            penalties[corridor] = max(seconds, penalties.get(corridor, 0))
        factors = {"moderate": 1.5, "heavy": 2.5, "construction": 3.0}
        traffic = {}
        for key, condition in self.traffic.items():
            corridor = data.edges[key].road.corridor
            traffic[corridor] = max(factors[condition], traffic.get(corridor, 1))
        return data.view(
            objective,
            [data.edges[key].road.corridor for key in self.closures],
            penalties,
            traffic,
            restricted,
        )


class Scenario(Input):
    region: Region = DEFAULT_REGION
    title: str = Field(
        default="Intelligent Emergency Response — Islamabad", min_length=1, max_length=100
    )
    emergencies: list[Emergency] = Field(min_length=1, max_length=8)
    units: list[Resource] = Field(min_length=1, max_length=8)
    facility: str = Field(max_length=24)
    hospital_capacity: int = Field(default=4, ge=0, le=30)
    hospital_available: bool = True
    conditions: Conditions = Field(default_factory=Conditions)

    @model_validator(mode="after")
    def check_dataset(self):
        data = dataset(self.region)
        ids = [item.id for item in (*self.units, *self.emergencies)]
        if len(ids) != len(set(ids)):
            raise ValueError("Incident and vehicle IDs must be unique.")
        if any(item.node not in data.nodes for item in (*self.units, *self.emergencies)):
            raise ValueError("Snap incident and vehicle locations to the road network first.")
        if self.facility not in facility_access(self.region):
            raise ValueError("Choose a mapped hospital with a road access point in the extract.")
        self.conditions.network("time", self.region)
        return self


class RouteInput(Input):
    region: Region = DEFAULT_REGION
    job_id: UUID = Field(default_factory=uuid4)
    start: Node
    goal: Node
    algorithms: list[Algorithm] = Field(default_factory=lambda: ["astar"], min_length=1, max_length=5)
    objective: Objective = "time"
    conditions: Conditions = Field(default_factory=Conditions)
    depth: int = Field(default=12, ge=0, le=40)


@lru_cache(maxsize=4)
def facility_access(region: Region = DEFAULT_REGION):
    data = dataset(region)
    matching = {}
    for facility in data.facilities.values():
        if facility.kind != "hospital":
            continue
        try:
            matching[facility.id] = data.snap(facility.position, 200)
        except ValueError:
            continue
    return matching


def demo_scenario(region: Region = DEFAULT_REGION, center=None):
    if region != DEFAULT_REGION:
        return regional_demo(region, center)
    data = dataset(region)
    hospital = next(f for f in data.facilities.values() if "Islamabad Medical" in f.name)
    campus = next(f for f in data.facilities.values() if "COMSATS" in f.name)
    victim = data.snap((73.1579, 33.6501))[0]
    unit = data.snap((73.1476, 33.6517))[0]
    other = data.snap(campus.position, 200)[0]
    secondary = data.snap((73.1633, 33.6462))[0]
    third = data.snap((73.1594, 33.6494), 230)[0]
    return Scenario(
        facility=hospital.id,
        units=[
            Resource(id="medic_01", node=other, kind="ambulance", equipment=["medical"]),
            Resource(id="rescue_02", node=unit, kind="rescue", equipment=["extrication", "medical"]),
            Resource(id="engine_03", node=secondary, kind="firetruck", equipment=["fire"]),
        ],
        emergencies=[
            Emergency(id="accident_01", node=victim, equipment="extrication", vehicle_type="rescue"),
            Emergency(id="medical_02", node=secondary, category="medical", severity="moderate"),
            Emergency(
                id="fire_03",
                node=third,
                category="fire",
                severity="severe",
                equipment="fire",
                vehicle_type="firetruck",
                transport=False,
            ),
        ],
    )


def regional_demo(region: Region, center):
    data = dataset(region)
    access = facility_access(region)
    point = center or COVERAGE[region][2]
    center_node, _ = data.snap(point, 3000)
    graph = data.view("time")
    ordered = sorted(access, key=lambda key: degrees_distance(point, data.facilities[key].position))
    for hospital in ordered[:24]:
        target = access[hospital][0]
        route = search(graph, center_node, target, record=False)
        if len(route["path"]) < 4:
            continue
        out = route["path"]
        return Scenario(
            region=region,
            title=f"Simulated emergency response — {COVERAGE[region][0]}",
            facility=hospital,
            units=[
                Resource(id="medic_01", node=out[1], kind="ambulance", equipment=["medical"]),
                Resource(
                    id="rescue_02", node=out[0], kind="rescue", equipment=["extrication", "medical"]
                ),
                Resource(id="engine_03", node=out[2], kind="firetruck", equipment=["fire"]),
            ],
            emergencies=[
                Emergency(id="accident_01", node=out[1], equipment="extrication", vehicle_type="rescue"),
                Emergency(id="medical_02", node=out[2], category="medical", severity="moderate"),
                Emergency(
                    id="fire_03",
                    node=out[-2],
                    category="fire",
                    severity="severe",
                    equipment="fire",
                    vehicle_type="firetruck",
                    transport=False,
                ),
            ],
        )
    raise ValueError("No suitable mapped hospital route for this demonstration location.")


def run_routes(request: RouteInput):
    graph = request.conditions.network(request.objective, request.region)
    return [
        search(graph, request.start, request.goal, name, max_depth=request.depth)
        for name in dict.fromkeys(request.algorithms)
    ]


def allocate(scenario: Scenario):
    started = perf_counter()
    graph = scenario.conditions.network("time", scenario.region)
    trace = Trace("csp")
    hospital_node = facility_access(scenario.region)[scenario.facility][0]
    domains, costs = {}, {}
    for incident in scenario.emergencies:
        domains[incident.id] = []
        delivery = (
            search(graph, incident.node, hospital_node, record=False) if incident.transport else None
        )
        for unit in scenario.units:
            reason = ""
            if not unit.available:
                reason = "Vehicle is unavailable in this simulation."
            elif incident.equipment not in unit.equipment:
                reason = f"Missing {incident.equipment} equipment."
            elif incident.vehicle_type != unit.kind:
                reason = f"This incident requires a {incident.vehicle_type}."
            elif unit.capacity < incident.people:
                reason = "Vehicle capacity is lower than the simulated victim count."
            elif delivery and not scenario.hospital_available:
                reason = "The chosen hospital is marked unavailable in the simulation."
            elif delivery and delivery["path_cost"] is None:
                reason = "The selected hospital is unreachable on the directed road graph."
            else:
                route = search(graph, unit.node, incident.node, record=False)
                if route["path_cost"] is None:
                    reason = "No open directed route to the incident."
                else:
                    price = route["path_cost"] + (delivery["path_cost"] if delivery else 0)
                    if price > unit.fuel:
                        reason = "Estimated mission time exceeds the simulated vehicle budget."
                    else:
                        costs[incident.id, unit.id] = price
                        domains[incident.id].append(unit.id)
            if reason:
                trace.emit("reject", victim=incident.id, vehicle=unit.id, reason=reason)
        domains[incident.id].sort(key=lambda unit: costs[incident.id, unit])
    priority = sorted(
        scenario.emergencies, key=lambda item: ("critical", "severe", "moderate").index(item.severity)
    )
    return assign_domains(
        domains,
        costs,
        scenario.units,
        scenario.emergencies,
        scenario.hospital_capacity,
        trace,
        [item.id for item in priority],
        started,
    )


class OptimizeInput(Input):
    job_id: UUID = Field(default_factory=uuid4)
    scenario: Scenario
    algorithm: Literal["hill_climbing", "genetic_algorithm"]
    objective: Objective = "time"
    generations: int = Field(default=18, ge=1, le=40)
    seed: int = Field(default=42, ge=0, le=2000000)
    population: int = Field(default=14, ge=4, le=30)
    mutation: float = Field(default=0.2, ge=0, le=1)
    crossover: float = Field(default=0.8, ge=0, le=1)


def optimize(request: OptimizeInput, *, data=None):
    started = perf_counter()
    scenario = request.scenario
    graph = scenario.conditions.network(request.objective, scenario.region, data=data)
    points = {"depot": scenario.units[0].node} | {item.id: item.node for item in scenario.emergencies}
    initial = tuple(key for key in points if key != "depot")
    legs = {
        (a, b): search(graph, points[a], points[b], record=False)
        for a in points
        for b in initial
        if a != b
    }
    trace = Trace(request.algorithm, limit=500)

    def cost(order):
        return sum(
            legs[a, b]["path_cost"] if legs[a, b]["path_cost"] is not None else float("inf")
            for a, b in zip(("depot", *order), order)
        )

    initial_cost = cost(initial)
    if initial_cost == float("inf") or any(value["path_cost"] is None for value in legs.values()):
        return {
            "status": "unreachable_pair",
            "algorithm": request.algorithm,
            "compute_ms": (perf_counter() - started) * 1000,
            "unreachable": [list(pair) for pair, value in legs.items() if value["path_cost"] is None],
        }
    if request.algorithm == "hill_climbing":
        best, history = hill_climbing(initial, cost, trace, request.generations)
    else:
        best, history = genetic_algorithm(
            initial,
            cost,
            trace,
            size=request.population,
            generations=request.generations,
            seed=request.seed,
            mutation=request.mutation,
            crossover=request.crossover,
        )

    def edges(order):
        return [edge for a, b in zip(("depot", *order), order) for edge in legs[a, b]["edge_ids"]]

    return {
        "status": "complete",
        "algorithm": request.algorithm,
        "compute_ms": (perf_counter() - started) * 1000,
        "improvement": initial_cost - cost(best),
        "improvement_percent": (initial_cost - cost(best)) / initial_cost * 100 if initial_cost else 0,
        "iterations": len(history) - 1,
        "parameters": request.model_dump(
            include={"generations", "population", "mutation", "crossover", "seed"}
        ),
        "termination": "local_optimum"
        if any(x["event"] == "local_optimum" for x in trace.events)
        else "iteration_limit",
        "objective": request.objective,
        "initial": initial,
        "best": best,
        "initial_cost": initial_cost,
        "best_cost": cost(best),
        "initial_edges": edges(initial),
        "best_edges": edges(best),
        "generations": history,
        "trace": trace.events,
        "trace_truncated": trace.total > len(trace.events),
        "legs": {f"{a}:{b}": leg["edge_ids"] for (a, b), leg in legs.items()},
    }


class ReasonInput(Input):
    scenario: Scenario
    mode: Literal[
        "eligibility", "connections", "reachable_locations", "recommendations", "forward", "backward"
    ]
    incident: Label | None = None


def reason(request: ReasonInput):
    scenario = request.scenario
    data = dataset(scenario.region)
    incident = next(
        (item for item in scenario.emergencies if item.id == request.incident), scenario.emergencies[0]
    )
    graph = scenario.conditions.network("time", scenario.region)
    hospital_node = facility_access(scenario.region)[scenario.facility][0]
    structured = [
        ["victim", incident.id, incident.severity],
        ["requires", incident.id, incident.equipment],
        ["position", incident.id, f"node_{incident.node}"],
    ]
    if scenario.hospital_available and scenario.hospital_capacity >= incident.people:
        structured.append(["hospital", scenario.facility, f"node_{hospital_node}"])
    for key, seconds in scenario.conditions.hazards.items():
        road = data.edges[key].road
        if seconds:
            structured.append(["hazard", f"node_{road.u}", "simulated_penalty"])
    blockers = []
    for unit in scenario.units:
        structured.extend([["vehicle", unit.id, unit.kind], ["position", unit.id, f"node_{unit.node}"]])
        structured.extend(["equipment", unit.id, gear] for gear in unit.equipment)
        if unit.available:
            structured.append(["available", unit.id])
        reachable = search(graph, unit.node, incident.node, record=False)["path_cost"] is not None
        causes = []
        if not unit.available:
            causes.append("unavailable")
        if incident.equipment not in unit.equipment:
            causes.append("required equipment missing")
        if incident.vehicle_type != unit.kind:
            causes.append("wrong vehicle type")
        if unit.capacity < incident.people:
            causes.append("insufficient simulated capacity")
        if not reachable:
            causes.append("no open directed route")
        if causes:
            blockers.append({"vehicle": unit.id, "reasons": causes})
    if request.mode not in ("forward", "backward"):
        if len(data.edges) <= 4000:
            pairs = {(u, v) for u in data.nodes for v, _, _ in graph.outgoing(u)}
        else:
            # Keep exact directed witnesses between the entities queried by the lesson.
            nodes = {hospital_node, incident.node, *(unit.node for unit in scenario.units)}
            pairs = set()
            for start, goal in permutations(sorted(nodes), 2):
                route = search(graph, start, goal, record=False)
                pairs.update(zip(route["path"], route["path"][1:]))
        roads = [["road", f"node_{u}", f"node_{v}"] for u, v in sorted(pairs)]
        bindings = execute(request.mode, structured + roads)
        return {
            "engine": "Python knowledge base",
            "query": request.mode,
            "bindings": bindings,
            "status": "solutions" if bindings else "no_solution",
            "facts": structured,
            "blocked": blockers,
            "road_facts": len(roads),
            "road_scope": "full extract"
            if len(data.edges) <= 4000
            else "open path witnesses between named entities",
        }

    facts = {f"{incident.id}:{incident.severity}", f"{incident.id}:requires_{incident.equipment}"}
    eligible = {unit.id for unit in scenario.units} - {item["vehicle"] for item in blockers}
    rules = [
        ("simulated severity policy", {f"{incident.id}:critical"}, f"{incident.id}:priority_review")
    ]
    for unit in sorted(eligible):
        facts.add(f"{unit}:passes_simulated_constraints")
        rules.append(
            ("educational dispatch rule", {f"{unit}:passes_simulated_constraints"}, f"{unit}:candidate")
        )
    if eligible:
        rules.extend(
            ("candidate exists", {f"{unit}:candidate"}, f"{incident.id}:dispatch_candidate")
            for unit in sorted(eligible)
        )
    else:
        facts.add(f"{incident.id}:no_compatible_vehicle")
        rules.append(
            (
                "unresolved dispatch",
                {f"{incident.id}:no_compatible_vehicle"},
                f"{incident.id}:review_constraints",
            )
        )
    if request.mode == "forward":
        known, trace = forward_chaining(facts, rules)
        return {
            "engine": "Python forward chaining",
            "status": "complete" if known - facts else "no_conclusion",
            "rules": [(name, sorted(premises), conclusion) for name, premises, conclusion in rules],
            "facts": sorted(facts),
            "conclusions": sorted(known - facts),
            "trace": trace,
            "blocked": blockers,
        }
    proof, trace = backward_chaining(f"{incident.id}:dispatch_candidate", facts, rules)
    return {
        "engine": "Python backward chaining",
        "status": proof["status"],
        "rules": [(name, sorted(premises), conclusion) for name, premises, conclusion in rules],
        "facts": sorted(facts),
        "proof": proof,
        "trace": trace,
        "blocked": blockers,
    }

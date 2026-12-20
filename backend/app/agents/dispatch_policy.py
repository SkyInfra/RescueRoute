"""Educational incident rules, facility fit and resource assignment."""

from ..algorithms.common import Trace
from ..algorithms.csp import assign_domains
from ..expert_system.backward_chaining import backward_chaining
from ..expert_system.forward_chaining import forward_chaining
from ..geography.discovery import costs
from ..geography.network import dataset, degrees_distance
from ..geography.scenario import Emergency, demo_scenario, facility_access
from ..knowledge_base.prolog_bridge import execute
from .response_rules import CAPABILITIES, PRIORITY_RULES, RESPONSE_RULES, ROAD_LIMITS


def analyze(report, node, identifier, verify_logic=False):
    facts = {f"category:{report.category}", f"condition:{report.condition}"}
    observations = {
        "injured": report.injured,
        "active_fire": report.active_fire,
        "trapped": report.trapped or report.condition == "trapped",
        "flooded": report.flooded,
    }
    facts.update(name for name, observed in observations.items() if observed)
    if report.people and report.people > 2:
        facts.add("multiple_victims")
    if report.category == "accident" and report.injured is None:
        facts.add("accident_assessment")
    rules = [
        (name, premises, f"respond:{capability}") for name, premises, capability in RESPONSE_RULES
    ] + list(PRIORITY_RULES)
    known, forward = forward_chaining(facts, rules)
    capabilities = [name for name in CAPABILITIES if f"respond:{name}" in known]
    priority = next((name for name in ("critical", "severe") if f"priority:{name}" in known), "moderate")
    objective = "hazard" if "objective:hazard" in known else "time"
    tasks = {}
    proofs, backward = {}, []
    for index, capability in enumerate(capabilities):
        target = f"respond:{capability}"
        proofs[capability], events = backward_chaining(target, facts, rules)
        backward.extend(events)
        kind, equipment = CAPABILITIES[capability]
        tasks[capability] = Emergency(
            id=identifier if index == 0 else f"response_{capability}",
            node=node,
            category=report.category,
            severity=priority,
            equipment=equipment,
            vehicle_type=kind,
            people=report.people or 1,
            transport=kind == "ambulance" and not report.on_site,
        )
    bindings = []
    if verify_logic:
        logic_facts = [["reported_fact", fact] for fact in sorted(facts)]
        for rule, premises, capability in RESPONSE_RULES:
            logic_facts.append(["response_rule", rule, capability])
            logic_facts.extend(["response_premise", rule, premise] for premise in sorted(premises))
        bindings = execute("response_requirements", logic_facts)
        if {row["capability"] for row in bindings} != set(capabilities):
            raise RuntimeError(
                "Python and Python knowledge base disagreed on the educational response requirements."
            )
    first = next(iter(tasks.values()), None)
    return (
        first,
        objective,
        {
            "facts": sorted(facts),
            "rules": [(name, sorted(premises), conclusion) for name, premises, conclusion in rules],
            "forward": forward,
            "backward": backward,
            "proof": proofs[capabilities[0]] if capabilities else None,
            "proofs": proofs,
            "conclusions": sorted(known - facts),
            "requirements": first.model_dump() if first else None,
            "tasks": {capability: task.model_dump() for capability, task in tasks.items()},
            "prolog": {"query": "response_requirements", "bindings": bindings} if verify_logic else None,
            "population_assumed": report.people is None,
            "objective": objective,
        },
    )


def dispatch_graph(scenario, objective, kind, *, data=None):
    return scenario.conditions.network(objective, scenario.region, ROAD_LIMITS.get(kind, ()), data=data)


def response_roster(region, center=None):
    scenario = demo_scenario(region, center)
    closest = scenario.units[0]
    scenario.units.extend(
        [
            closest.model_copy(
                update={
                    "id": "medic_04",
                    "node": scenario.units[1].node,
                    "capacity": 4,
                }
            ),
            scenario.units[1].model_copy(
                update={
                    "id": "rescue_05",
                    "equipment": ["water", "medical"],
                    "capacity": 4,
                }
            ),
        ]
    )
    return scenario


def roster(region, center):
    scenario = response_roster(region, center)
    data = dataset(region)
    target = scenario.emergencies[0].node
    origin = data.nodes[target]
    engine = next(unit for unit in scenario.units if unit.kind == "firetruck")
    graph = dispatch_graph(scenario, "time", engine.kind)
    stations = sorted(
        (item for item in data.facilities.values() if item.kind == "fire_station" and item.name),
        key=lambda item: (degrees_distance(item.position, origin), item.id),
    )
    for station in stations[:5]:
        try:
            candidate, _ = data.snap(station.position, 200)
        except ValueError:
            continue
        if target in costs(graph, candidate, [target]):
            engine.node, engine.station = candidate, station.name[:200]
            break
    return scenario


def select_hospital(scenario, incident, *, data=None):
    data = data or dataset(scenario.region)
    access = facility_access(scenario.region)
    graph = scenario.conditions.network("time", scenario.region, data=data)
    shortlist_size = 12
    named = {item.id for item in data.facilities.values() if item.kind == "hospital" and item.name}
    times = costs(
        graph, incident.node, [access[key][0] for key in named if key in access], limit=shortlist_size
    )
    capability = "trauma" if incident.equipment == "extrication" else "general"
    facts = [["hospital_requirement", incident.id, capability]]
    rows = []
    for hospital in data.facilities.values():
        if hospital.kind != "hospital" or not hospital.name:
            continue
        node = access.get(hospital.id, (None,))[0]
        # This teaching policy assigns the same simulated profile to every mapped hospital.
        capacity, capabilities = 4, ["general", "trauma"]
        reasons = []
        if node is None:
            reasons.append("No mapped road access point.")
        elif node not in times:
            reasons.append(
                "Outside the first 12 settled hospital road access points."
                if len(times) == shortlist_size
                else "No open directed route to this access point."
            )
        if incident.people > capacity:
            reasons.append("Simulated capacity is below the reported victim count.")
        if not reasons:
            facts.append(["simulated_hospital", hospital.id, capability, "available"])
            facts.append(["transport_witness", incident.id, hospital.id])
        rows.append(
            {
                "id": hospital.id,
                "name": hospital.name,
                "node": node,
                "capacity": capacity,
                "capabilities": capabilities,
                "eta_s": times.get(node),
                "reasons": reasons,
            }
        )
    bindings = execute("transport_eligibility", facts)
    eligible = {row["hospital"] for row in bindings}
    rows.sort(
        key=lambda row: (
            row["id"] not in eligible,
            row["eta_s"] if row["eta_s"] is not None else float("inf"),
            row["id"],
        )
    )
    return (rows[0] if rows and rows[0]["id"] in eligible else None), {
        "capability": capability,
        "access_point_limit": shortlist_size,
        "candidates": rows,
        "query": "transport_eligibility",
        "facts": facts,
        "bindings": bindings,
        "reason": "Minimum estimated road time among hospitals permitted by Python knowledge base. Hospital capabilities, capacity and availability are simulated.",
    }


def allocate_resources(scenario, tasks, reserved, hospital, *, data=None):
    domains, prices, rows = {}, {}, []
    trace = Trace("csp")
    for capability, incident in tasks.items():
        graph = dispatch_graph(scenario, "time", incident.vehicle_type, data=data)
        domains[incident.id] = []
        for unit in scenario.units:
            reasons = []
            if not unit.available or unit.id in reserved:
                reasons.append("Already assigned or unavailable.")
            if unit.kind != incident.vehicle_type:
                reasons.append(f"Requires a {incident.vehicle_type}.")
            if incident.equipment not in unit.equipment:
                reasons.append(f"Missing {incident.equipment} equipment.")
            if unit.capacity < incident.people:
                reasons.append("Insufficient simulated vehicle capacity.")
            if incident.transport and hospital is None:
                reasons.append("No eligible simulated hospital destination.")
            eta = None
            if not reasons:
                eta = costs(graph, unit.node, [incident.node]).get(incident.node)
                if eta is None:
                    reasons.append("No directed route meeting this vehicle’s road restrictions.")
                elif eta + (hospital["eta_s"] if incident.transport else 0) > unit.fuel:
                    reasons.append("Exceeds the simulated vehicle time budget.")
            if reasons:
                trace.emit("reject", victim=incident.id, vehicle=unit.id, reason=" ".join(reasons))
            else:
                prices[incident.id, unit.id] = eta
                domains[incident.id].append(unit.id)
            rows.append({"id": unit.id, "capability": capability, "eta_s": eta, "reasons": reasons})
        domains[incident.id].sort(key=lambda unit: (prices[incident.id, unit], unit))

    # Each capability has a different vehicle class except dry and water rescue. They share
    # the rescue domain and the exclusive CSP constraint handles assignments within it.
    from itertools import combinations

    best = None
    ordered = list(tasks.items())
    for count in range(len(ordered), 0, -1):
        for group in combinations(ordered, count):
            if any(not domains[task.id] for _, task in group):
                continue
            result = assign_domains(
                {task.id: domains[task.id] for _, task in group},
                prices,
                scenario.units,
                [task for _, task in group],
                hospital["capacity"] if hospital else 0,
                trace,
                exclusive=True,
            )
            if result["status"] != "solved":
                continue
            key = sum(prices[item] for item in result["assignments"].items())
            if best is None or key < best[0]:
                best = key, result
        if best:
            break
    result = best[1] if best else {"assignments": {}, "status": "unsatisfiable"}
    missing = [name for name, item in ordered if item.id not in result["assignments"]]
    return result | {
        "domains": domains,
        "candidates": rows,
        "missing_capabilities": missing,
        "status": "partial" if missing and best else result["status"],
        "trace": trace.events,
    }

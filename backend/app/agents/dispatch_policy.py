"""Educational incident rules, facility fit and resource assignment."""

from ..algorithms.common import Trace
from ..algorithms.csp import assign_domains
from ..expert_system.backward_chaining import backward_chaining
from ..expert_system.forward_chaining import forward_chaining
from ..geography.discovery import costs
from ..geography.network import dataset
from ..geography.scenario import Emergency, demo_scenario, facility_access
from ..knowledge_base.prolog_bridge import execute

PROFILES = {
    "medical": ("ambulance", "medical"),
    "accident": ("ambulance", "medical"),
    "multiple": ("ambulance", "medical"),
    "fire": ("firetruck", "fire"),
    "flood": ("rescue", "water"),
    "infrastructure": ("rescue", "extrication"),
    "industrial": ("rescue", "extrication"),
}


def analyze(report, node, identifier):
    facts = {f"category:{report.category}", f"condition:{report.condition}"}
    if report.people > 2:
        facts.add("multiple_victims")
    rules = [
        (f"category {category}", {f"category:{category}"}, f"respond:{kind}:{gear}")
        for category, (kind, gear) in PROFILES.items()
    ] + [
        ("reported entrapment", {"condition:trapped"}, "respond:rescue:extrication"),
        ("reported immediate danger", {"condition:danger"}, "priority:critical"),
        ("reported entrapment priority", {"condition:trapped"}, "priority:critical"),
        ("multiple simulated victims", {"multiple_victims"}, "priority:severe"),
        ("fire priority", {"category:fire"}, "priority:severe"),
        ("ordinary road objective", {"condition:clear"}, "objective:time"),
        ("obstruction routing policy", {"condition:hazard"}, "objective:hazard"),
    ]
    known, forward = forward_chaining(facts, rules)
    response = (
        "respond:rescue:extrication"
        if "condition:trapped" in facts
        else ("respond:" + ":".join(PROFILES[report.category]))
    )
    _, kind, equipment = response.split(":")
    priority = next((name for name in ("critical", "severe") if f"priority:{name}" in known), "moderate")
    objective = "hazard" if "objective:hazard" in known else "time"
    proof, backward = backward_chaining(response, facts, rules)
    incident = Emergency(
        id=identifier,
        node=node,
        category=report.category,
        severity=priority,
        equipment=equipment,
        vehicle_type=kind,
        people=report.people,
        transport=kind != "firetruck" and not report.on_site,
    )
    return (
        incident,
        objective,
        {
            "facts": sorted(facts),
            "rules": [(name, sorted(premises), conclusion) for name, premises, conclusion in rules],
            "forward": forward,
            "backward": backward,
            "proof": proof,
            "conclusions": sorted(known - facts),
            "requirements": incident.model_dump(),
            "objective": objective,
        },
    )


def roster(region, center):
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


def select_hospital(scenario, incident):
    data = dataset(scenario.region)
    access = facility_access(scenario.region)
    graph = scenario.conditions.network("time", scenario.region)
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
        "reason": "Minimum estimated road time among hospitals permitted by SWI-Prolog. Hospital capabilities, capacity and availability are simulated.",
    }


def allocate_unit(scenario, incident, reserved, hospital):
    graph = scenario.conditions.network("time", scenario.region)
    prices = {}
    rows = []
    trace = Trace("csp")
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
        eta = None
        if not reasons:
            candidates = costs(graph, unit.node, [incident.node])
            eta = candidates.get(incident.node)
            if eta is None:
                reasons.append("No open directed route to the incident.")
            elif eta + (hospital["eta_s"] if hospital else 0) > unit.fuel:
                reasons.append("Exceeds the simulated vehicle time budget.")
        if reasons:
            trace.emit("reject", victim=incident.id, vehicle=unit.id, reason=" ".join(reasons))
        else:
            prices[incident.id, unit.id] = eta + (hospital["eta_s"] if hospital else 0)
        rows.append({"id": unit.id, "eta_s": eta, "reasons": reasons})
    eligible = sorted((unit for _, unit in prices), key=lambda unit: (prices[incident.id, unit], unit))
    result = assign_domains(
        {incident.id: eligible},
        prices,
        scenario.units,
        [incident],
        hospital["capacity"] if hospital else 0,
        trace,
        [incident.id],
    )
    return result | {"candidates": rows}

"""Evaluate the classroom knowledge base using bounded, request-local relations."""

from collections import defaultdict
from time import monotonic

from ..algorithms.common import checkpoint

ENGINE = "Python knowledge base"
PRIORITY = {"critical": 1, "severe": 2, "moderate": 3}
ARITY = {
    "vehicle": 2,
    "victim": 2,
    "available": 1,
    "equipment": 2,
    "requires": 2,
    "requires_vehicle": 2,
    "people": 2,
    "capacity": 2,
    "position": 2,
    "road": 2,
    "hospital": 2,
    "hazard": 2,
    "zone": 2,
    "unreachable": 1,
    "simulated_hospital": 3,
    "hospital_requirement": 2,
    "transport_witness": 2,
    "reported_fact": 1,
    "response_rule": 2,
    "response_premise": 2,
}


def resource_conflicts(*, available, equipment, required, kind, required_kind, capacity, people):
    """Basic checks shared by reasoning and CSP. Grid lessons omit type and passenger requirements."""
    conflicts = {}
    if not available:
        conflicts["unavailable"] = "Vehicle is unavailable in this simulation."
    if required not in equipment:
        conflicts["required equipment missing"] = f"Missing {required} equipment."
    if required_kind is not None and kind != required_kind:
        conflicts["wrong vehicle type"] = f"This incident requires a {required_kind}."
    if capacity < people:
        conflicts["insufficient simulated capacity"] = (
            "Vehicle capacity is lower than the simulated victim count."
        )
    return conflicts


class Knowledge:
    def __init__(self, facts):
        self.deadline = monotonic() + 4
        self.relations = defaultdict(list)
        for index, fact in enumerate(facts):
            self.check()
            if (
                index >= 160_000
                or not fact
                or any(not isinstance(value, str) or len(value) > 240 for value in fact)
                or ARITY.get(fact[0]) != len(fact) - 1
            ):
                raise ValueError("Invalid or excessive knowledge-base facts.")
            self.relations[fact[0]].append(tuple(fact[1:]))
        self.positions = self.index("position")
        self.gear = self.index("equipment")
        self.neighbors = self.index("road")
        self.paths = {}

    def check(self):
        checkpoint()
        if monotonic() >= self.deadline:
            raise RuntimeError("The knowledge-base query exceeded its time limit.")

    def index(self, relation):
        grouped = defaultdict(list)
        for key, value in self.relations[relation]:
            grouped[key].append(value)
        return grouped

    def reachable(self, source, target):
        """Memoize directed graph traversal for each source within this query."""
        self.check()
        if source == target:
            return True
        if source not in self.paths:
            seen = {source}
            pending = [source]
            while pending:
                self.check()
                for node in self.neighbors.get(pending.pop(), ()):
                    if node not in seen:
                        seen.add(node)
                        pending.append(node)
            self.paths[source] = seen
        return target in self.paths[source]

    def suitable(self):
        # Join vehicle and incident facts by their IDs before testing directed reachability.
        kinds = dict(self.relations["vehicle"])
        required_kinds = dict(self.relations["requires_vehicle"])
        capacities = dict(self.relations["capacity"])
        people = dict(self.relations["people"])
        for (vehicle,) in self.relations["available"]:
            self.check()
            for victim, required in self.relations["requires"]:
                if not resource_conflicts(
                    available=True,
                    equipment=self.gear[vehicle],
                    required=required,
                    kind=kinds.get(vehicle),
                    required_kind=required_kinds.get(victim),
                    capacity=int(capacities.get(vehicle, 0)),
                    people=int(people.get(victim, 0)),
                ):
                    yield vehicle, victim

    def eligible(self):
        for vehicle, victim in self.suitable():
            for start in self.positions.get(vehicle, ()):
                for goal in self.positions.get(victim, ()):
                    if self.reachable(start, goal):
                        yield vehicle, victim

    def connections(self):
        for (vehicle,) in self.relations["available"]:
            self.check()
            for start in self.positions.get(vehicle, ()):
                for hospital, goal in self.relations["hospital"]:
                    if self.reachable(start, goal):
                        yield vehicle, hospital

    def reachable_locations(self):
        for source, start in self.relations["position"]:
            self.check()
            for target, goal in self.relations["position"]:
                if source != target and self.reachable(start, goal):
                    yield source, target

    def recommendations(self):
        matches = defaultdict(list)
        for vehicle, victim in self.eligible():
            self.check()
            matches[victim].append(vehicle)
        prioritized = sorted(
            (
                (victim, PRIORITY[severity])
                for victim, severity in self.relations["victim"]
                if severity in PRIORITY
            ),
            key=lambda item: item[1],
        )
        # The reference rules list eligible conclusions before fallback conclusions at the same priority.
        results = []
        for victim, priority in prioritized:
            for vehicle in matches[victim]:
                results.append((victim, priority, vehicle, "eligible_route"))
        for victim, priority in prioritized:
            if not matches[victim]:
                results.append((victim, priority, "none", "no_eligible_route"))
        yield from sorted(results, key=lambda item: item[1])

    def reasons(self):
        available = set(self.relations["available"])
        vehicles = [vehicle for vehicle, _ in self.relations["vehicle"]]
        danger = set(self.relations["hazard"])
        required = self.index("requires")
        for victim, _ in self.relations["victim"]:
            for vehicle in vehicles:
                if (vehicle,) not in available:
                    yield victim, vehicle, "unavailable_vehicle"
        for victim, cell in self.relations["position"]:
            if (cell, "danger") in danger:
                for vehicle in vehicles:
                    for gear in required.get(victim, ()):
                        if gear not in self.gear.get(vehicle, ()):
                            yield victim, vehicle, "missing_hazard_equipment"
        for (victim,) in self.relations["unreachable"]:
            yield victim, "none", "blocked_or_disconnected"

    def transport_eligibility(self):
        witnesses = self.index("transport_witness")
        available = defaultdict(list)
        for hospital, capability, status in self.relations["simulated_hospital"]:
            if status == "available":
                available[capability].append(hospital)
        for incident, capability in self.relations["hospital_requirement"]:
            for hospital in available[capability]:
                for witness in witnesses.get(incident, ()):
                    if witness == hospital:
                        yield incident, hospital

    def response_requirements(self):
        reported = set(self.relations["reported_fact"])
        premises = self.index("response_premise")
        for rule, capability in self.relations["response_rule"]:
            if all((fact,) in reported for fact in premises.get(rule, ())):
                yield capability, rule


QUERIES = {
    "suitability": (Knowledge.suitable, ("vehicle", "victim")),
    "eligibility": (Knowledge.eligible, ("vehicle", "victim")),
    "connections": (Knowledge.connections, ("vehicle", "hospital")),
    "recommendations": (Knowledge.recommendations, ("victim", "priority", "vehicle", "reason")),
    "reasons": (Knowledge.reasons, ("victim", "vehicle", "reason")),
    "capabilities": (lambda kb: kb.relations["equipment"], ("vehicle", "equipment")),
    "reachable_locations": (Knowledge.reachable_locations, ("from", "to")),
    "transport_eligibility": (Knowledge.transport_eligibility, ("incident", "hospital")),
    "response_requirements": (Knowledge.response_requirements, ("capability", "rule")),
}


def execute(query, facts):
    """Return variable bindings from a fixed query, without accepting programs or goals."""
    if query not in QUERIES:
        raise ValueError("Query is outside the approved knowledge-base predicates.")
    evaluate, names = QUERIES[query]
    knowledge = Knowledge(facts)
    rows = []
    for values in evaluate(knowledge):
        knowledge.check()
        if len(rows) >= 20_000:
            raise RuntimeError("The knowledge-base query exceeded its result limit.")
        rows.append(dict(zip(names, values, strict=True)))
    return rows

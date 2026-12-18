"""Vehicle assignment using minimum remaining values and forward checking."""

from time import perf_counter

from .common import Trace
from .search import search


def solve_csp(city, vehicles, victims, hospital_capacity, priority=None):
    started = perf_counter()
    trace = Trace("csp")
    costs = {}
    domains = {victim.id: [] for victim in victims}
    hospitals = city.hospitals()
    delivery = {}
    for victim in victims:
        if victim.hospital:
            options = [search(city, victim.position, point, record=False) for point in hospitals]
            reachable = [route["path_cost"] for route in options if route["path"]]
            delivery[victim.id] = min(reachable, default=None)
        else:
            delivery[victim.id] = 0

        for vehicle in vehicles:
            reason = None
            if not vehicle.available:
                reason = "vehicle unavailable"
            elif victim.requires not in vehicle.equipment:
                reason = "required equipment missing"
            elif victim.hospital and vehicle.kind == "firetruck":
                reason = "vehicle cannot transport to hospital"
            elif delivery[victim.id] is None:
                reason = "no reachable hospital"
            else:
                route = search(city, vehicle.position, victim.position, record=False)
                if route["path_cost"] is None:
                    reason = "victim inaccessible"
                else:
                    cost = route["path_cost"] + delivery[victim.id]
                    if cost > min(vehicle.fuel, vehicle.mission_limit):
                        reason = "fuel or mission cost limit"
                    else:
                        costs[victim.id, vehicle.id] = cost
                        domains[victim.id].append(vehicle.id)
            if reason:
                trace.emit("reject", victim=victim.id, vehicle=vehicle.id, reason=reason)
        domains[victim.id].sort(key=lambda vid: (costs[victim.id, vid], vid))

    return assign_domains(domains, costs, vehicles, victims, hospital_capacity, trace, priority, started)


def assign_domains(
    domains,
    costs,
    vehicles,
    victims,
    hospital_capacity,
    trace,
    priority=None,
    started=None,
    exclusive=False,
):
    """Solve validated domains with MRV, resource accounting and forward checking."""
    started = perf_counter() if started is None else started
    vehicle_by_id = {vehicle.id: vehicle for vehicle in vehicles}
    victims_by_id = {victim.id: victim for victim in victims}
    assigned = {}
    loads = {vehicle.id: 0 for vehicle in vehicles}
    fuel = {vehicle.id: vehicle.fuel for vehicle in vehicles}
    backtracks = visits = attempts = 0
    budget = 8000
    rank = {victim: i for i, victim in enumerate(priority or [])}

    def rejection(victim, vehicle, beds):
        if exclusive and loads[vehicle]:
            return "vehicle already assigned to a simultaneous task"
        if (
            loads[vehicle] + getattr(victims_by_id[victim], "people", 1)
            > vehicle_by_id[vehicle].capacity
        ):
            return "remaining capacity"
        if fuel[vehicle] < costs[victim, vehicle]:
            return "remaining fuel"
        if victims_by_id[victim].hospital and beds < getattr(victims_by_id[victim], "people", 1):
            return "hospital capacity"
        return None

    def assign(remaining, beds):
        nonlocal backtracks, visits, attempts
        if not remaining:
            return True
        if visits >= budget:
            return False
        visits += 1
        filtered = {}
        for victim, candidates in remaining.items():
            filtered[victim] = []
            for vehicle in candidates:
                reason = rejection(victim, vehicle, beds)
                if reason:
                    trace.emit(
                        "reject", victim=victim, vehicle=vehicle, reason=reason, assigned=assigned.copy()
                    )
                else:
                    filtered[victim].append(vehicle)
        victim = min(filtered, key=lambda key: (len(filtered[key]), rank.get(key, len(rank)), key))
        if not filtered[victim]:
            trace.emit("empty_domain", victim=victim, domains=filtered)
            return False
        candidates = filtered.pop(victim)
        people = getattr(victims_by_id[victim], "people", 1)
        for vehicle in candidates:
            attempts += 1
            assigned[victim] = vehicle
            loads[vehicle] += people
            fuel[vehicle] -= costs[victim, vehicle]
            trace.emit(
                "assign", victim=victim, vehicle=vehicle, assignment=assigned.copy(), domains=filtered
            )
            if assign(filtered, beds - people * int(victims_by_id[victim].hospital)):
                return True
            del assigned[victim]
            loads[vehicle] -= people
            fuel[vehicle] += costs[victim, vehicle]
            backtracks += 1
            trace.emit("backtrack", victim=victim, vehicle=vehicle, assignment=assigned.copy())
            if visits >= budget:
                break
        return False

    solved = assign(domains, hospital_capacity)
    return {
        "status": "solved" if solved else "budget" if visits >= budget else "unsatisfiable",
        "assignments": assigned,
        "domains": domains,
        "backtracks": backtracks,
        "attempted": attempts,
        "unassigned": [item.id for item in victims if item.id not in assigned],
        "compute_ms": (perf_counter() - started) * 1000,
        "trace": trace.events,
        "trace_truncated": trace.total > len(trace.events),
    }

"""Visit equal-priority, compatible on-site reports as a sequential teaching mission."""

from ..geography.network import dataset
from ..geography.road_snap import RoadSnap, with_snaps
from ..geography.scenario import OptimizeInput, optimize
from .dispatch_policy import analyze, roster
from .emergency_orchestrator import snap_emergency


def optimize_dispatch(reports, positions):
    region = reports[0].region
    scenario = roster(region, reports[0].city_center())
    data = dataset(region)
    snaps = [snap_emergency(report, validate_access=False) for report in reports]
    data = with_snaps(data, [*snaps, *positions.values()])
    incidents = []
    for index, (report, snap) in enumerate(zip(reports, snaps)):
        incident, _, analysis = analyze(report, snap.node, f"stop_{index}")
        if not incident or len(analysis["tasks"]) != 1:
            raise ValueError("Optimization requires compatible, moderate-priority on-site reports.")
        incidents.append(incident)
    profiles = {(item.severity, item.vehicle_type, item.equipment) for item in incidents}
    if (
        len(profiles) != 1
        or incidents[0].severity != "moderate"
        or any(item.transport for item in incidents)
    ):
        raise ValueError("Optimization requires compatible, moderate-priority on-site reports.")
    if len({item.node for item in incidents}) != len(incidents):
        raise ValueError("Use distinct mapped road locations for the visits.")
    first = incidents[0]
    unit = next(
        (
            unit
            for unit in scenario.units
            if unit.kind == first.vehicle_type
            and first.equipment in unit.equipment
            and unit.available
            and unit.capacity >= max(item.people for item in incidents)
        ),
        None,
    )
    if unit is None:
        raise ValueError("No compatible simulated resource can complete every visit.")
    origin = positions.get(unit.id, unit.node)
    unit.node = origin.node if isinstance(origin, RoadSnap) else origin
    scenario.units = [unit]
    scenario.emergencies = incidents
    results = [
        # The report API validates the inputs; temporary nodes only exist in this routing view.
        optimize(OptimizeInput.model_construct(scenario=scenario, algorithm=method), data=data)
        for method in ("hill_climbing", "genetic_algorithm")
    ]
    eligible = [row for row in results if row["status"] == "complete" and row["best_cost"] <= unit.fuel]
    if not eligible:
        raise ValueError("The optimizers found no complete sequence within the simulated travel budget.")
    best = min(eligible, key=lambda row: (row["best_cost"], row["best"], row["algorithm"]))
    by_id = dict(zip((item.id for item in incidents), reports))
    return (
        [by_id[key] for key in best["best"]],
        unit.id,
        {
            "selected": best["algorithm"],
            "initial_cost": best["initial_cost"],
            "best_cost": best["best_cost"],
            "initial": best["initial"],
            "sequence": best["best"],
            "unit": unit.id,
            "results": results,
        },
    )

"""Build scenario facts and expose the historical Prolog lesson interface."""

from pathlib import Path

from ..models import City
from .engine import execute

__all__ = ["ROOT", "execute", "scenario_facts"]
ROOT = Path(__file__).parent


def cell(position):
    return f"cell_{position[0]}_{position[1]}"


def scenario_facts(scenario, city=None):
    city = city or City(scenario)
    facts = []
    for vehicle in scenario.vehicles:
        facts.extend(
            [["vehicle", vehicle.id, vehicle.kind], ["position", vehicle.id, cell(vehicle.position)]]
        )
        if vehicle.available:
            facts.append(["available", vehicle.id])
        facts.extend(["equipment", vehicle.id, gear] for gear in vehicle.equipment)
    for victim in scenario.victims:
        facts.extend(
            [
                ["victim", victim.id, victim.severity],
                ["position", victim.id, cell(victim.position)],
                ["requires", victim.id, victim.requires],
            ]
        )
        if not city.passable(victim.position) or not list(city.neighbors(victim.position)):
            facts.append(["unreachable", victim.id])
    for i, point in enumerate(city.hospitals()):
        facts.append(["hospital", f"hospital_{i}", cell(point)])
    for y, row in enumerate(city.grid):
        for x, terrain in enumerate(row):
            point = (x, y)
            if terrain in ("danger", "damaged", "water", "blocked"):
                facts.append(["hazard", cell(point), terrain])
            if terrain in ("danger", "hospital", "station", "center", "park"):
                facts.append(["zone", cell(point), terrain])
            if city.passable(point):
                facts.extend(["road", cell(point), cell(neighbor)] for neighbor in city.neighbors(point))
    return facts

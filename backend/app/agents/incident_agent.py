"""Detect scheduled environmental changes and apply validated incidents."""

from ..models import INCIDENT_TERRAIN


class IncidentAgent:
    def perceive(self, simulation):
        return [incident for incident in simulation.pending if incident.tick <= simulation.tick]

    def act(self, simulation, incident):
        cell = incident.position
        terrain = INCIDENT_TERRAIN[incident.kind]
        if terrain not in simulation.city.costs and any(
            vehicle.position == cell for vehicle in simulation.vehicles.values()
        ):
            return False
        # Fire or earthquake can affect an off-road building without turning it into a road.
        if simulation.city.passable(cell) or terrain not in simulation.city.costs:
            simulation.city.grid[cell[1]][cell[0]] = terrain
        simulation.active.append(incident)
        simulation.revision += 1
        simulation.log("incident", f"{incident.kind.title()} reported at ({cell[0]}, {cell[1]}).")
        return True

    def update(self, simulation):
        for incident in self.perceive(simulation):
            if self.act(simulation, incident):
                simulation.pending.remove(incident)

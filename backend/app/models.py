"""Validated input and the shared four-directional city environment."""

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, model_validator

Index = Annotated[int, Field(strict=True, ge=0, le=47)]
Point = tuple[Index, Index]
Identifier = Annotated[str, StringConstraints(pattern=r"^[a-z][a-z0-9_]{0,23}$")]
Terrain = Literal[
    "road",
    "congested",
    "damaged",
    "danger",
    "blocked",
    "building",
    "commercial",
    "water",
    "park",
    "hospital",
    "station",
    "center",
    "bridge",
]
Algorithm = Literal["bfs", "dfs", "ids", "ucs", "astar"]
Equipment = Literal["medical", "fire", "extrication", "water"]
Severity = Literal["moderate", "severe", "critical"]
IncidentKind = Literal["fire", "earthquake", "flood", "blockage", "collapse"]

COSTS = {
    "road": 1,
    "congested": 3,
    "damaged": 5,
    "danger": 8,
    "park": 2,
    "hospital": 1,
    "station": 1,
    "center": 1,
    "bridge": 1,
}
INCIDENT_TERRAIN = {
    "fire": "danger",
    "earthquake": "damaged",
    "flood": "water",
    "blockage": "blocked",
    "collapse": "blocked",
}


class Input(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class Vehicle(Input):
    id: Identifier
    position: Point
    kind: Literal["ambulance", "firetruck", "rescue"] = "ambulance"
    equipment: list[Equipment] = Field(default_factory=lambda: ["medical"], max_length=4)
    available: bool = True
    capacity: int = Field(default=1, ge=1, le=12)
    fuel: int = Field(default=300, ge=0, le=10000)
    mission_limit: int = Field(default=250, ge=1, le=10000)


class Victim(Input):
    id: Identifier
    position: Point
    severity: Severity = "moderate"
    requires: Equipment = "medical"
    hospital: bool = True


class Incident(Input):
    position: Point
    kind: IncidentKind
    tick: int = Field(default=0, ge=0, le=2000)


class Scenario(Input):
    name: str = Field(min_length=1, max_length=70, pattern=r"^[^\x00-\x1f]+$")
    description: str = Field(default="", max_length=400)
    grid: list[list[Terrain]] = Field(min_length=3, max_length=48)
    costs: dict[Terrain, Annotated[int, Field(strict=True, ge=1, le=50)]] = Field(
        default_factory=dict, max_length=9
    )
    vehicles: list[Vehicle] = Field(default_factory=list, max_length=12)
    victims: list[Victim] = Field(default_factory=list, max_length=12)
    incidents: list[Incident] = Field(default_factory=list, max_length=50)
    hospital_capacity: int = Field(default=12, ge=0, le=50)
    seed: int = Field(default=42, ge=0, le=2147483647)

    @model_validator(mode="after")
    def validate_city(self):
        width = len(self.grid[0])
        if not 3 <= width <= 48 or any(len(row) != width for row in self.grid):
            raise ValueError("Grid must be rectangular and between 3×3 and 48×48.")
        if any(terrain not in COSTS for terrain in self.costs):
            raise ValueError("Only passable terrain may have a movement cost.")
        entities = [*self.vehicles, *self.victims]
        if len({item.id for item in entities}) != len(entities):
            raise ValueError("Vehicle and victim identifiers must be unique.")
        if len({item.position for item in entities}) != len(entities):
            raise ValueError("Vehicles and victims need distinct starting cells.")
        city = City(self)
        if any(not city.passable(item.position) for item in entities):
            raise ValueError("Vehicles and victims must start on traversable cells.")
        if any(not city.contains(item.position) for item in self.incidents):
            raise ValueError("Incident is outside the grid.")
        return self


class City:
    def __init__(self, scenario: Scenario):
        self.grid = [row.copy() for row in scenario.grid]
        self.costs = COSTS | scenario.costs
        self.minimum = min(self.costs.values())
        self.width, self.height = len(self.grid[0]), len(self.grid)

    def contains(self, point: Point) -> bool:
        x, y = point
        return 0 <= x < self.width and 0 <= y < self.height

    def passable(self, point: Point) -> bool:
        return self.contains(point) and self.grid[point[1]][point[0]] in self.costs

    def neighbors(self, point: Point):
        x, y = point
        for neighbor in ((x + 1, y), (x, y + 1), (x - 1, y), (x, y - 1)):
            if self.passable(neighbor):
                yield neighbor

    def cost(self, point: Point) -> int:
        return self.costs[self.grid[point[1]][point[0]]]

    def hospitals(self) -> list[Point]:
        return [
            (x, y)
            for y, row in enumerate(self.grid)
            for x, terrain in enumerate(row)
            if terrain == "hospital"
        ]

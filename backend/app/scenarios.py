"""Deterministic city and reproducible teaching scenarios."""

from .models import Scenario

CATALOG = [
    ("basic", "Basic Rescue", "Follow an ambulance from dispatch to pickup and hospital delivery."),
    ("bfs", "BFS Shortest Path", "Find the minimum number of movements across equal-cost roads."),
    ("dfs", "DFS Exploration", "Follow deep branches and backtrack through dead ends."),
    ("ids", "IDS Depth Search", "Watch depth limits increase on a compact city."),
    ("weighted", "Weighted Terrain", "Compare a short hazardous crossing with a cheaper detour."),
    ("astar", "A* Heuristic Navigation", "Observe Manhattan cost guide a search around buildings."),
    ("unreachable", "Unreachable Victim", "Inspect a victim isolated by four road closures."),
    ("replan", "Dynamic Road Blockage", "A road closes after the ambulance begins moving."),
    ("multiple", "Multiple Rescue Vehicles", "Dispatch three eligible units to separate victims."),
    ("hill", "Hill Climbing Optimization", "Improve a deliberately inefficient visitation order."),
    ("genetic", "Genetic Algorithm Optimization", "Evolve permutations across several generations."),
    ("equipment", "CSP Equipment Constraint", "The nearest vehicle lacks extrication equipment."),
    ("unsatisfiable", "Unsatisfiable CSP", "No available vehicle carries the required equipment."),
    (
        "backtrack",
        "CSP Backtracking",
        "A cheap first assignment leaves two victims competing for one unit.",
    ),
    ("prolog", "Prolog and Expert Reasoning", "Query eligibility, reachability and priority rules."),
    (
        "complete",
        "Complete Disaster Mission",
        "Respond to concurrent incidents across Central District.",
    ),
]


def make_scenario(key):
    _, name, description = next(entry for entry in CATALOG if entry[0] == key)
    if key == "backtrack":
        return Scenario.model_validate(
            {
                "name": name,
                "description": description,
                "grid": [["road"] * 5 for _ in range(3)],
                "hospital_capacity": 0,
                "vehicles": [
                    {"id": "first", "position": [0, 0], "equipment": ["medical", "fire"]},
                    {"id": "second", "position": [4, 0], "equipment": ["medical"]},
                    {"id": "third", "position": [4, 2], "equipment": ["fire"]},
                ],
                "victims": [
                    {"id": "a", "position": [0, 1], "hospital": False},
                    {"id": "b", "position": [1, 1], "requires": "fire", "hospital": False},
                    {"id": "c", "position": [2, 1], "requires": "fire", "hospital": False},
                ],
            }
        )
    grid = [["road"] * 18 for _ in range(12)]
    vehicles = [{"id": "unit_01", "position": [1, 5], "capacity": 2}]
    victims = [{"id": "victim_01", "position": [7, 5], "severity": "critical"}]
    incidents = []
    grid[5][0] = "hospital"
    if key in {
        "basic",
        "astar",
        "multiple",
        "hill",
        "genetic",
        "equipment",
        "unsatisfiable",
        "prolog",
        "complete",
        "replan",
    }:
        for y in range(12):
            for x in range(18):
                if x % 5 not in (0, 1) and y % 4 not in (1, 2):
                    features = ("building", "commercial", "park", "building")
                    grid[y][x] = features[(x * 3 + y * 7) % len(features)]
        for x, y, terrain in [
            (0, 5, "hospital"),
            (16, 9, "station"),
            (11, 1, "center"),
            (2, 10, "water"),
            (2, 11, "water"),
            (3, 10, "bridge"),
            (4, 1, "congested"),
            (4, 6, "damaged"),
            (12, 6, "danger"),
            (13, 6, "danger"),
            (12, 5, "damaged"),
            (15, 2, "congested"),
        ]:
            grid[y][x] = terrain
    if key == "weighted":
        for x in range(2, 7):
            grid[5][x] = "danger"
    if key == "dfs":
        grid = [["blocked"] * 10 for _ in range(7)]
        for x, y in [(x, 5) for x in range(8) if x != 3] + [
            (2, 6),
            (1, 6),
            (0, 6),
            (1, 4),
            (1, 3),
            (2, 3),
            (3, 3),
            (4, 3),
            (5, 3),
            (6, 3),
            (7, 3),
            (7, 4),
            (7, 5),
            (2, 4),
        ]:
            grid[y][x] = "road"
        grid[5][0] = "hospital"
    if key == "bfs":
        grid = [["road"] * 9 for _ in range(7)]
        grid[5][0] = "hospital"
        grid[5][4] = "building"
    if key == "ids":
        grid = [["road"] * 6 for _ in range(4)]
        grid[1][0] = "hospital"
        vehicles[0]["position"] = [1, 1]
        victims[0]["position"] = [4, 2]
    if key == "unreachable":
        for x, y in [(6, 5), (8, 5), (7, 4), (7, 6)]:
            grid[y][x] = "blocked"
    if key in {"replan", "complete"}:
        incidents.append({"position": [4, 5], "kind": "blockage", "tick": 2})
    if key in {"multiple", "complete", "prolog", "equipment", "unsatisfiable"}:
        victims[0].update(requires="extrication", hospital=False)
        if key != "unsatisfiable":
            vehicles.append(
                {
                    "id": "unit_02",
                    "position": [16, 9],
                    "kind": "firetruck",
                    "equipment": ["fire", "extrication"],
                    "capacity": 2,
                }
            )
        if key in {"multiple", "complete", "prolog"}:
            vehicles.append(
                {"id": "unit_03", "position": [11, 1], "equipment": ["medical"], "capacity": 2}
            )
            victims += [
                {"id": "victim_02", "position": [14, 2], "severity": "severe"},
                {"id": "victim_03", "position": [14, 9], "requires": "fire", "hospital": False},
                {"id": "victim_04", "position": [3, 9], "severity": "moderate"},
            ]
    if key == "complete":
        incidents += [
            {"position": [12, 6], "kind": "fire"},
            {"position": [15, 2], "kind": "earthquake"},
            {"position": [9, 10], "kind": "flood"},
            {"position": [9, 4], "kind": "collapse"},
        ]
        victims[0].update(requires="medical", hospital=True)
    if key in {"hill", "genetic"}:
        points = [(16, 9), (3, 1), (14, 2), (4, 9), (11, 5), (10, 10), (17, 5), (1, 1)]
        victims = [
            {"id": f"victim_{i + 1:02}", "position": position}
            for i, position in enumerate(points[: 5 if key == "hill" else 8])
        ]
    return Scenario(
        name=name,
        description=description,
        grid=grid,
        vehicles=vehicles,
        victims=victims,
        incidents=incidents,
    )


PRESETS = {key: make_scenario(key) for key, _, _ in CATALOG}

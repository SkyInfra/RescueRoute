from collections import deque
from random import Random

import pytest

from backend.app.algorithms.search import SEARCH, search
from backend.app.models import City, Scenario
from backend.app.scenarios import PRESETS


def city(rows):
    return City(Scenario(name="test", grid=rows))


@pytest.mark.parametrize("algorithm", SEARCH)
def test_endpoints_and_path_validity(algorithm):
    grid = city([["road", "road", "road"], ["road", "blocked", "road"], ["road"] * 3])
    assert search(grid, (0, 0), (0, 0), algorithm)["path_cost"] == 0
    assert search(grid, (0, 0), (1, 0), algorithm)["path"]
    assert search(grid, (1, 1), (0, 0), algorithm)["status"] == "blocked_endpoint"
    assert search(grid, (0, 0), (1, 1), algorithm)["status"] == "blocked_endpoint"
    with pytest.raises(ValueError):
        search(grid, (9, 0), (0, 0), algorithm)
    result = search(grid, (0, 0), (2, 2), algorithm)
    assert result["path"][0] == (0, 0)
    assert result["path"][-1] == (2, 2)
    assert all(b in grid.neighbors(a) for a, b in zip(result["path"], result["path"][1:]))
    assert result["path_cost"] == sum(grid.cost(point) for point in result["path"][1:])


@pytest.mark.parametrize("algorithm", SEARCH)
def test_unreachable(algorithm):
    grid = city([["road", "blocked", "road"]] * 3)
    assert search(grid, (0, 0), (2, 2), algorithm)["status"] == "unreachable"


def test_bfs_optimum_uses_queue_and_deterministic_neighbors():
    grid = city([["road"] * 3 for _ in range(3)])
    result = search(grid, (0, 0), (2, 2), "bfs")
    assert result["path"] == [(0, 0), (1, 0), (2, 0), (2, 1), (2, 2)]
    expansions = [e for e in result["trace"] if e["event"] == "expand_node"]
    assert expansions[1]["frontier"] == [(0, 1)]


def test_dfs_can_take_a_longer_path_and_backtrack():
    grid = City(PRESETS["dfs"])
    dfs = search(grid, (1, 5), (7, 5), "dfs")
    bfs = search(grid, (1, 5), (7, 5), "bfs")
    assert dfs["path_length"] > bfs["path_length"]
    assert any(e["event"] == "backtrack" for e in dfs["trace"])
    open_grid = city([["road"] * 4 for _ in range(4)])
    assert search(open_grid, (0, 0), (0, 1), "dfs")["path_length"] > 1


def test_ids_limits_and_shallowest_route():
    grid = City(PRESETS["ids"])
    assert search(grid, (1, 1), (4, 2), "ids", 3)["status"] == "depth_limit"
    result = search(grid, (1, 1), (4, 2), "ids", 4)
    assert result["path_length"] == 4
    assert [e["depth_limit"] for e in result["trace"] if e["event"] == "iteration"] == list(range(5))
    assert any(e["event"] == "cutoff" for e in result["trace"])


def test_weighted_detour():
    grid = City(PRESETS["weighted"])
    bfs, ucs, astar = (search(grid, (1, 5), (7, 5), name) for name in ("bfs", "ucs", "astar"))
    assert ucs["path_length"] > bfs["path_length"]
    assert ucs["path_cost"] < bfs["path_cost"]
    assert astar["path_cost"] == ucs["path_cost"] == 8
    assert any(e.get("f") == e.get("g", 0) + e.get("h", 0) for e in astar["trace"])


def test_weighted_cost_matches_independent_relaxation_on_seeded_maps():
    rng = Random(42)
    for _ in range(20):
        rows = [
            [rng.choice(["road", "danger", "damaged", "blocked"]) for _ in range(5)] for _ in range(5)
        ]
        rows[0][0] = rows[4][4] = "road"
        grid = city(rows)
        queue = deque([(0, 0)])
        costs = {(0, 0): 0}
        while queue:
            node = queue.popleft()
            for neighbor in grid.neighbors(node):
                candidate = costs[node] + grid.cost(neighbor)
                if candidate < costs.get(neighbor, float("inf")):
                    costs[neighbor] = candidate
                    queue.append(neighbor)
        assert costs.get((4, 4)) == search(grid, (0, 0), (4, 4), "ucs")["path_cost"]
        assert costs.get((4, 4)) == search(grid, (0, 0), (4, 4), "astar")["path_cost"]


@pytest.mark.parametrize("key", list(PRESETS))
def test_preset_grid_and_positions_are_valid(key):
    scene = PRESETS[key]
    grid = City(scene)
    assert grid.neighbors
    assert all(grid.passable(entity.position) for entity in [*scene.vehicles, *scene.victims])
    assert all(grid.contains(incident.position) for incident in scene.incidents)

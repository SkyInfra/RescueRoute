import pytest

from backend.app.agents.optimization_agent import OptimizationAgent
from backend.app.agents.reasoning_agent import ReasoningAgent
from backend.app.algorithms.csp import solve_csp
from backend.app.algorithms.search import search
from backend.app.models import City
from backend.app.scenarios import PRESETS
from backend.app.simulation import Simulation


@pytest.mark.parametrize(
    ("scenario_id", "algorithm", "status"),
    [
        ("bfs", "bfs", "found"),
        ("dfs", "dfs", "found"),
        ("ids", "ids", "found"),
        ("weighted", "ucs", "found"),
        ("astar", "astar", "found"),
    ],
)
def test_teaching_route(scenario_id, algorithm, status):
    scene = PRESETS[scenario_id]
    result = search(City(scene), scene.vehicles[0].position, scene.victims[0].position, algorithm)
    assert result["status"] == status
    assert result["trace"]


@pytest.mark.parametrize(
    ("scenario_id", "rescued"),
    [("basic", 1), ("unreachable", 0), ("replan", 1), ("multiple", 4), ("complete", 4)],
)
def test_teaching_mission(scenario_id, rescued):
    sim = Simulation(PRESETS[scenario_id])
    for _ in range(100):
        sim.step()
        if sim.state == "complete":
            break
    assert sim.state == "complete"
    assert sim.snapshot()["stats"]["rescued"] == rescued


@pytest.mark.parametrize(
    ("scenario_id", "algorithm"), [("hill", "hill_climbing"), ("genetic", "genetic_algorithm")]
)
def test_teaching_optimization(scenario_id, algorithm):
    result = OptimizationAgent().decide(
        PRESETS[scenario_id],
        algorithm,
        population=24,
        generations=24,
        mutation=0.2,
        crossover=0.8,
        seed=42,
    )
    assert result["best_cost"] < result["initial_cost"]


@pytest.mark.parametrize(
    ("scenario_id", "status"), [("equipment", "solved"), ("unsatisfiable", "unsatisfiable")]
)
def test_teaching_allocation(scenario_id, status):
    scene = PRESETS[scenario_id]
    assert (
        solve_csp(City(scene), scene.vehicles, scene.victims, scene.hospital_capacity)["status"]
        == status
    )


def test_teaching_prolog():
    result = ReasoningAgent().decide(PRESETS["prolog"], "prolog")
    assert len(result["rows"]) == 6
    assert result["rows"][0]["priority"] == 1

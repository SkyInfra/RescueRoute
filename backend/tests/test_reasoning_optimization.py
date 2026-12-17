from itertools import permutations

import pytest

from backend.app.agents.optimization_agent import OptimizationAgent
from backend.app.agents.reasoning_agent import ReasoningAgent
from backend.app.algorithms.common import Trace
from backend.app.algorithms.csp import solve_csp
from backend.app.algorithms.genetic_algorithm import genetic_algorithm, order_crossover, swap_mutation
from backend.app.algorithms.hill_climbing import hill_climbing
from backend.app.expert_system.backward_chaining import backward_chaining
from backend.app.expert_system.forward_chaining import forward_chaining
from backend.app.knowledge_base.prolog_bridge import execute, scenario_facts
from backend.app.models import City, Scenario, Vehicle, Victim
from backend.app.scenarios import PRESETS

PARAMS = {"population": 18, "generations": 18, "mutation": 0.2, "crossover": 0.8, "seed": 42}


def test_genetic_primitives_preserve_all_genes():
    initial = ("a", "b", "c", "d")
    for other in permutations(initial):
        for left in range(4):
            for right in range(left + 1, 5):
                child = order_crossover(initial, other, left, right)
                assert sorted(child) == list(initial)
                assert child[left:right] == initial[left:right]
                assert sorted(swap_mutation(child, 0, 2)) == list(initial)


def test_optimizer_uses_real_paths_and_reproducible_elitism():
    scene = PRESETS["hill"]
    agent = OptimizationAgent()
    for method in ("hill_climbing", "genetic_algorithm"):
        result = agent.decide(scene, method, **PARAMS)
        again = agent.decide(scene, method, **PARAMS)
        assert result["best"] == again["best"]
        assert result["history"] == again["history"]
        assert sorted(result["best"]) == sorted(result["initial"])
        assert result["best_cost"] == sum(City(scene).cost(point) for point in result["best_path"][1:])
        best = [entry["best"] for entry in result["history"]]
        assert best == sorted(best, reverse=True)
        assert result["improvement"] == pytest.approx(
            100 * (result["initial_cost"] - best[-1]) / result["initial_cost"]
        )
    assert agent.decide(PRESETS["unreachable"], "hill_climbing", **PARAMS)["status"] == "unreachable"


def test_small_optimum_against_exhaustive_reference():
    initial = ("c", "a", "b")
    values = {"a": 0, "b": 1, "c": 2}

    def score(route):
        return sum((values[item] - i) ** 2 for i, item in enumerate(route))

    optimum = min(map(score, permutations(initial)))
    candidate, _ = hill_climbing(initial, score, Trace("hill_climbing"))
    assert score(candidate) == optimum
    candidate, _ = genetic_algorithm(initial, score, Trace("genetic_algorithm"), seed=42)
    assert score(candidate) == optimum


@pytest.mark.parametrize(
    ("key", "status"), [("equipment", "solved"), ("unsatisfiable", "unsatisfiable")]
)
def test_csp_filters_equipment(key, status):
    scene = PRESETS[key]
    result = solve_csp(City(scene), scene.vehicles, scene.victims, scene.hospital_capacity)
    assert result["status"] == status
    assert any(item.get("reason") == "required equipment missing" for item in result["trace"])
    if status == "solved":
        assert result["assignments"] == {"victim_01": "unit_02"}


def test_csp_uses_forward_checking_and_backtracking():
    scene = Scenario(
        name="CSP backtracking",
        grid=[["road"] * 5 for _ in range(3)],
        vehicles=[
            Vehicle(id="first", position=(0, 0), equipment=["medical", "fire"]),
            Vehicle(id="second", position=(4, 0), equipment=["medical"]),
            Vehicle(id="third", position=(4, 2), equipment=["fire"]),
        ],
        victims=[
            Victim(id="a", position=(0, 1), hospital=False),
            Victim(id="b", position=(1, 1), requires="fire", hospital=False),
            Victim(id="c", position=(2, 1), requires="fire", hospital=False),
        ],
    )
    result = solve_csp(City(scene), scene.vehicles, scene.victims, 0)
    assert result["assignments"]["a"] == "second"
    assert result["backtracks"] > 0
    assert any(event["event"] == "empty_domain" for event in result["trace"])
    assert any(event.get("reason") == "remaining capacity" for event in result["trace"])


def test_real_prolog_bindings_recursion_and_rejections():
    facts = scenario_facts(PRESETS["prolog"])
    assert execute("suitability", facts)
    rows = execute("eligibility", facts)
    assert {"vehicle": "unit_02", "victim": "victim_01"} in rows
    assert len(rows) == 6
    assert execute("connections", facts)
    assert ReasoningAgent().decide(PRESETS["prolog"], "prolog")["rows"][0]["priority"] == 1
    with pytest.raises(ValueError):
        execute("unknown_query", facts)


def test_forward_and_backward_chaining_explain_and_break_cycles():
    rules = [("cycle", {"b"}, "a"), ("reverse", {"a"}, "b"), ("derive", {"known"}, "a")]
    forward, trace = forward_chaining({"known"}, rules)
    assert forward == {"known", "a", "b"}
    assert [event["rule"] for event in trace] == ["derive", "reverse"]
    proof, trace = backward_chaining("b", {"known"}, rules)
    assert proof["status"] == "proved"
    assert any(event["event"] == "rule_proved" for event in trace)
    assert backward_chaining("b", set(), rules)[0]["status"] == "unresolved"

"""Correctness checks against the bundled OpenStreetMap extract and API."""

from itertools import pairwise

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from backend.app.algorithms.search import search
from backend.app.geography.mission import Mission
from backend.app.geography.network import dataset
from backend.app.geography.scenario import (
    OptimizeInput,
    ReasonInput,
    allocate,
    demo_scenario,
    facility_access,
    optimize,
    reason,
)
from backend.app.main import ORIGINS, app


@pytest.fixture
def scenario():
    return demo_scenario()


def test_geographic_extract_preserves_actual_directed_geometry_and_hospitals(scenario):
    data = dataset()
    assert len(data.nodes) == 1254
    assert len(data.edges) == 2697
    assert {data.facilities[key].name for key in facility_access()} == {
        "Shakeela Shabir Hospital",
        "Begam Jan Hospital",
        "HBS General Hospital",
        "Islamabad Medical Complex",
    }
    arcs = {(edge.road.u, edge.road.v) for edge in data.edges.values()}
    assert any(
        edge.road.oneway and (edge.road.v, edge.road.u) not in arcs for edge in data.edges.values()
    )
    assert len(arcs) < len(data.edges)  # Parallel arcs are distinct.
    assert sum(item.road.name == "Park Road" for item in data.edges.values()) > 10
    assert scenario.emergencies[0].node in data.nodes


@pytest.mark.parametrize("objective", ["distance", "time", "hazard"])
def test_astar_matches_ucs_and_uses_exact_geo_edges(scenario, objective):
    data = dataset()
    start, goal = scenario.units[1].node, scenario.emergencies[0].node
    baseline = search(data.view(objective), start, goal)
    penalized = data.edges[baseline["edge_ids"][10]].road.corridor
    graph = data.view(objective, penalties={penalized: 180})
    astar = search(graph, start, goal, "astar")
    uniform = search(graph, start, goal, "ucs")
    assert astar["path_cost"] == uniform["path_cost"]
    for edge, (before, after) in zip(astar["edge_ids"], pairwise(astar["path"]), strict=True):
        segment = data.edges[edge]
        assert (segment.road.u, segment.road.v) == (before, after)
        assert segment.road.shape[0] == data.nodes[before]
        assert segment.road.shape[-1] == data.nodes[after]
    for item in astar["trace"]:
        if "f" in item:
            assert item["f"] == pytest.approx(item["g"] + item["h"])
    if objective == "hazard":
        assert penalized not in {data.edges[edge].road.corridor for edge in astar["edge_ids"]}


def test_bfs_dfs_ids_have_distinct_real_road_expansions(scenario):
    graph = scenario.conditions.network("time")
    start, goal = scenario.units[1].node, scenario.emergencies[0].node
    breadth, depth, iterative = [search(graph, start, goal, key) for key in ("bfs", "dfs", "ids")]
    assert breadth["path_length"] == iterative["path_length"] == 15
    assert depth["path_length"] == 59
    assert breadth["edge_ids"] != depth["edge_ids"]
    assert {"iteration", "cutoff", "backtrack"} <= {event["event"] for event in iterative["trace"]}
    assert search(graph, start, goal, "ids", max_depth=1)["status"] == "depth_limit"


def test_csp_prolog_and_python_expert_system_use_actual_scenario(scenario):
    solution = allocate(scenario)
    assert solution["assignments"]["accident_01"] == "rescue_02"
    assert any(
        event.get("vehicle") == "medic_01" and "extrication" in event.get("reason", "")
        for event in solution["trace"]
    )
    scenario.units[1].available = False
    assert not allocate(scenario)["assignments"]
    scenario.units[1].available = True
    result = reason(ReasonInput(scenario=scenario, mode="eligibility"))
    assert result["bindings"] == [{"vehicle": "rescue_02", "victim": "accident_01"}]
    reachability = reason(ReasonInput(scenario=scenario, mode="reachable_locations"))
    assert len(reachability["bindings"]) > 4
    assert (
        "accident_01:dispatch_candidate"
        in reason(ReasonInput(scenario=scenario, mode="forward"))["conclusions"]
    )
    assert reason(ReasonInput(scenario=scenario, mode="backward"))["proof"]["status"] == "proved"


@pytest.mark.parametrize("algorithm", ["hill_climbing", "genetic_algorithm"])
def test_hill_and_ga_report_measured_directed_route_costs(scenario, algorithm):
    output = optimize(OptimizeInput(scenario=scenario, algorithm=algorithm, seed=42))
    assert output["status"] == "complete"
    graph = scenario.conditions.network("time")
    assert graph.describe(output["best_edges"])["path_cost"] == pytest.approx(
        output["best_cost"], abs=2e-6
    )
    assert output["best_cost"] < output["initial_cost"]
    if algorithm == "genetic_algorithm":
        kinds = {step["event"] for step in output["trace"]}
        assert {"generation", "crossover", "mutation", "survivors"} <= kinds
        for item in output["trace"][0]["population"]:
            assert item["fitness"] == pytest.approx(1 / (1 + item["cost"]))


def test_geographic_replan_preserves_position_and_finishes_transport(scenario):
    mission = Mission(scenario, "astar", "time")
    mission.control("start")
    mission.tick(3)
    original_position = mission.position
    assert original_position != dataset().nodes[scenario.units[1].node]
    closure = mission.route["edge_ids"][10]
    mission.close(closure)
    assert mission.status == "held"
    assert mission.position == original_position
    assert mission.replan["time_delta_s"] == pytest.approx(31, abs=0.1)
    assert mission.remaining()["path_cost"] == pytest.approx(
        mission.remaining()["travel_seconds"], abs=0.01
    )
    closed = dataset().edges[closure].road.corridor
    assert all(dataset().edges[key].road.corridor != closed for key in mission.route["edge_ids"])
    mission.control("start")
    mission.tick(1000)
    assert mission.status == "complete"
    assert mission.position == dataset().nodes[facility_access()[scenario.facility][0]]
    assert {"pickup", "arrival"} <= {item["event"] for item in mission.events}


@pytest.mark.parametrize("segment", [0, 11])
def test_closing_only_exit_holds_as_unreachable(scenario, segment):
    mission = Mission(scenario, "astar", "time")
    mission.control("start")
    mission.tick(3)
    original = mission.position
    mission.close(mission.route["edge_ids"][segment])
    assert mission.status == "unreachable"
    assert mission.position == original
    assert mission.replan["distance_delta_m"] is None
    assert not mission.remaining()["edge_ids"]
    mission.reopen(mission.scenario.conditions.closures[-1])
    assert mission.status == "held" and mission.position == original
    mission.control("start")
    mission.tick(1)
    assert mission.position != original


def test_api_rejects_bad_coordinates_segments_prolog_and_socket_origins(scenario):
    with TestClient(app, base_url="http://127.0.0.1:8000") as client:
        url = "/api/geo/"
        assert client.post(url + "snap", json={"position": [181, 33]}).status_code == 422
        assert client.post(url + "snap", json={"position": [0, 0]}).status_code == 422
        request = scenario.model_dump(mode="json")
        request["conditions"]["closures"].append("1:2:0")
        assert client.post(url + "validate", json=request).status_code == 422
        request["conditions"]["closures"].clear()
        assert (
            client.post(url + "reason", json={"scenario": request, "mode": "shell"}).status_code == 422
        )
        assert client.get("/api/source/unapproved").status_code == 404
        with (
            pytest.raises(WebSocketDisconnect) as rejected,
            client.websocket_connect(
                "ws://127.0.0.1:8000/api/geo/ws", headers={"origin": "https://example.invalid"}
            ),
        ):
            pass
        assert getattr(rejected.value, "code", None) == 1008 or rejected.value.status_code == 403
        with client.websocket_connect(
            "ws://127.0.0.1:8000/api/geo/ws", headers={"origin": next(iter(ORIGINS))}
        ) as connection:
            assert connection is not None


@pytest.mark.parametrize("objective", ["distance", "time", "hazard"])
def test_consistent_geographic_estimate_and_independent_optimum(scenario, objective):
    data = dataset()
    start, goal = scenario.units[1].node, scenario.emergencies[0].node
    corridor = data.adjacency[start][0].road.corridor
    graph = data.view(objective, penalties={corridor: 180}, traffic={corridor: 2})
    assert graph.heuristic(goal, goal) == 0
    # Consistency plus a zero goal estimate implies admissibility.
    for edge in data.edges.values():
        u, v = edge.road.u, edge.road.v
        assert graph.heuristic(u, goal) <= graph.price(edge) + graph.heuristic(v, goal) + 1e-7
    # Bellman-Ford relaxation is independent of the production priority queues.
    costs = {start: 0.0}
    for _ in range(len(data.nodes) - 1):
        changed = False
        for edge in data.edges.values():
            u, v = edge.road.u, edge.road.v
            if u in costs and costs[u] + graph.price(edge) < costs.get(v, float("inf")):
                costs[v] = costs[u] + graph.price(edge)
                changed = True
        if not changed:
            break
    for method in ("ucs", "astar"):
        assert search(graph, start, goal, method)["path_cost"] == pytest.approx(costs[goal])

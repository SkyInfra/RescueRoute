"""Regression evidence for real city packs, execution metrics, and isolated simulation."""

import gzip
from itertools import pairwise

import pytest
from fastapi.testclient import TestClient

from backend.app.algorithms.search import search
from backend.app.geography import registry
from backend.app.geography.discovery import find, hospitals
from backend.app.geography.mission import FleetMission, Mission
from backend.app.geography.network import dataset, read_pack
from backend.app.geography.scenario import Conditions, ReasonInput, allocate, demo_scenario, reason
from backend.app.main import app
from scripts import manage_regions

BASE = "http://127.0.0.1:8000"


@pytest.mark.parametrize("city", registry.CITIES)
def test_real_city_pack_routes_and_allocates(city):
    _, region, center = registry.CITIES[city]
    data = dataset(region)
    scenario = demo_scenario(region, center)
    assert scenario.region == region and len(data.nodes) > 2000
    origin = scenario.units[1].node
    goal = scenario.emergencies[0].node
    route = search(data.view("time"), origin, goal)
    assert route["status"] == "found" and route["distance_m"] > 0
    assert allocate(scenario)["assignments"]["accident_01"] == "rescue_02"
    for identifier, (start, end) in zip(route["edge_ids"], pairwise(route["path"]), strict=True):
        road = data.edges[identifier].road
        assert (road.u, road.v) == (start, end)
        assert road.shape[0] == data.nodes[start] and road.shape[-1] == data.nodes[end]


def test_intercity_uses_one_contiguous_metropolitan_graph():
    with TestClient(app, base_url=BASE) as client:
        trip = client.post(
            "/api/geo/intercity", json={"origin": "islamabad", "destination": "rawalpindi"}
        )
        assert trip.status_code == 200, trip.text[:300]
        trip = trip.json()
        route = trip["route"]
        assert route["region"] == "metro" and route["status"] == "found"
        assert route["path"][0] == trip["start"] and route["path"][-1] == trip["goal"]
        assert 10_000 < route["distance_m"] < 35_000
        data = dataset("metro")
        assert all(data.edges[k].road.v == data.edges[n].road.u for k, n in pairwise(route["edge_ids"]))
        other = client.post("/api/geo/intercity", json={"origin": "lahore", "destination": "karachi"})
        assert other.status_code == 422


def test_install_verify_and_recoverable_removal(tmp_path, monkeypatch):
    monkeypatch.setattr(registry, "DATA_HOME", tmp_path)
    monkeypatch.setattr(manage_regions, "DATA_HOME", tmp_path)
    original = registry.bundle_path("swabi")
    corrupt = tmp_path / "corrupt.json.gz"
    corrupt.write_bytes(b"truncated gzip")
    with pytest.raises(ValueError, match="corrupt or truncated"):
        manage_regions.install("swabi", corrupt)
    corrupt.write_bytes(gzip.compress(b'{"metadata":{}}'))
    with pytest.raises(ValueError):
        manage_regions.install("swabi", corrupt)
    assert registry.pack_path("swabi") == original
    with pytest.raises(ValueError):
        read_pack(original, "metro")
    assert manage_regions.install("swabi", original)["nodes"] == 2508
    assert registry.pack_path("swabi").parent.name == "active"
    manage_regions.remove("swabi")
    assert not registry.pack_path("swabi").exists()
    with TestClient(app, base_url=BASE) as client:
        assert (
            client.post(
                "/api/geo/search", json={"region": "swabi", "start": "1", "goal": "2"}
            ).status_code
            == 422
        )
    assert len(list((tmp_path / "recovery").glob("*.json.gz"))) == 1
    manage_regions.restore("swabi")
    assert registry.pack_path("swabi") == original
    with pytest.raises(ValueError):
        registry.pack_path("../swabi")


def test_local_search_and_hospital_ranking():
    metro = demo_scenario("metro")
    assert any("hospital" in row["name"].lower() for row in find("metro", "hospital"))
    rankings = hospitals(metro, metro.emergencies[0].node)
    for objective in ("straight_m", "road_m", "eta_s"):
        scores = [row[objective] for row in rankings[objective]]
        assert scores and scores == sorted(scores)
    assert all(row["access_node"] for row in rankings["eta_s"])


def test_traffic_changes_measured_cost_and_respects_heuristic():
    scene = demo_scenario()
    start, goal = scene.units[1].node, scene.emergencies[0].node
    route = search(dataset().view("time"), start, goal)
    marker = route["edge_ids"][10]
    conditions = Conditions(traffic={marker: "heavy"})
    graph = conditions.network("time")
    astar, ucs = [search(graph, start, goal, method) for method in ("astar", "ucs")]
    assert astar["path_cost"] == ucs["path_cost"]
    assert astar["path_cost"] > route["path_cost"]
    assert search(conditions.network("distance"), start, goal)["distance_m"] == route["distance_m"]
    assert any(frame.get("movement_cost") for frame in astar["trace"])
    assert all(frame["file"] == "astar.py" for frame in astar["trace"])


def test_fleet_moves_multiple_units_and_recovers_a_closed_exit():
    scene = demo_scenario()
    fleet = FleetMission(scene, "astar", "time")
    assert len(fleet.members) == 3
    fleet.control("start")
    before = {unit.unit.id: unit.position for unit in fleet.members}
    fleet.tick(5)
    assert sum(unit.position != before[unit.unit.id] for unit in fleet.members) >= 2
    mission = Mission(scene, "astar", "time")
    closure = mission.route["edge_ids"][0]
    mission.close(closure)
    assert mission.status == "unreachable"
    mission.reopen(closure)
    assert mission.status == "held" and mission.route["edge_ids"]
    assert not mission.scenario.conditions.closures


def test_runtime_isolation_export_and_failed_prolog(monkeypatch, tmp_path):
    from backend.app import storage

    monkeypatch.setattr(storage, "DATABASE", tmp_path / "runs.sqlite3")
    scene = demo_scenario("swabi")
    default = demo_scenario()
    with TestClient(app, base_url=BASE) as client:
        assert (
            client.post("/api/geo/mission", json={"scenario": scene.model_dump(mode="json")}).status_code
            == 200
        )
        assert (
            client.post(
                "/api/geo/mission", json={"scenario": default.model_dump(mode="json")}
            ).status_code
            == 200
        )
        assert client.get("/api/geo/mission?region=swabi").json()["region"] == "swabi"
        assert client.get("/api/geo/mission").json()["region"] == "park-road"
        bad = scene.model_dump(mode="json")
        bad["region"] = "karachi"
        assert client.post("/api/geo/validate", json=bad).status_code == 422
        run = client.post(
            "/api/geo/search",
            json={
                "region": "swabi",
                "start": scene.units[1].node,
                "goal": scene.emergencies[0].node,
                "algorithms": ["ids"],
                "depth": 0,
            },
        )
        assert run.status_code == 200
        result = run.json()[0]
        assert result["status"] == "depth_limit"
        identifier = result["execution_id"]
        assert client.get(f"/api/geo/history/{identifier}").status_code == 404
        record = client.get(f"/api/geo/history/{identifier}?region=swabi").json()
        assert record["output"]["status"] == "depth_limit"
        assert "swabi,ids" in client.get("/api/geo/history.csv?region=swabi").text
        assert client.delete(f"/api/geo/history/{identifier}?region=swabi").status_code == 200
        assert client.get("/api/geo/history?region=swabi").json() == []
    scene.units[1].available = False
    inference = reason(ReasonInput(scenario=scene, mode="eligibility"))
    assert inference["status"] == "no_solution" and not inference["bindings"]

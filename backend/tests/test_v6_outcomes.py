"""Operator-facing mission outcomes come from the authoritative simulation."""

from fastapi.testclient import TestClient

from backend.app.geography.mission import Mission
from backend.app.geography.scenario import demo_scenario
from backend.app.main import app


def test_prepare_uses_the_selected_incident_and_rejects_unknown_ids():
    scenario = demo_scenario()
    chosen = scenario.emergencies[1]
    body = {"scenario": scenario.model_dump(mode="json"), "incident": chosen.id}
    with TestClient(app, base_url="http://127.0.0.1:8000") as client:
        response = client.post("/api/geo/mission", json=body)
        assert response.status_code == 200
        mission = response.json()
        assert mission["incident"] == chosen.id
        assert mission["incident_node"] == chosen.node
        assert mission["vehicle"] == "medic_01"
        assert mission["phase"] == "response"
        assert client.post("/api/geo/mission", json={**body, "incident": "missing"}).status_code == 422
        client.post("/api/geo/mission/control", json={"action": "stop"})


def test_closure_outcome_and_completed_mission_keep_real_measures():
    mission = Mission(demo_scenario(), "astar", "time")
    original_route = mission.route["edge_ids"]
    prior_seconds = mission.route["travel_seconds"]
    corridor_ids = {mission.data.edges[key].road.corridor for key in original_route}
    elsewhere = next(
        key for key, item in mission.data.edges.items() if item.road.corridor not in corridor_ids
    )
    mission.close(elsewhere)
    assert not mission.snapshot()["road_change"]["affected"]
    assert mission.snapshot()["replan_count"] == 0
    mission.close(original_route[10])
    revised = mission.snapshot()
    assert revised["road_change"]["affected"]
    assert revised["replan_count"] == 1
    assert revised["replan"]["replacement"]["edge_ids"] != original_route
    mission.control("start")
    mission.tick(1000)
    completed = mission.snapshot()
    assert completed["status"] == "complete"
    assert completed["phase"] == "transport"
    assert completed["traveled_m"] > 0
    assert completed["seconds"] > 0
    assert completed["estimated_travel_s"] > prior_seconds
    assert completed["hospital_name"]

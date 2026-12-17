import sqlite3

import pytest
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from backend.app import storage
from backend.app.main import app
from backend.app.models import Incident
from backend.app.scenarios import PRESETS
from backend.app.simulation import Simulation

ORIGIN = "http://127.0.0.1:5173"


@pytest.fixture
def client(monkeypatch, tmp_path):
    monkeypatch.setattr(storage, "DATABASE", tmp_path / "store.sqlite3")
    with TestClient(app, base_url="http://127.0.0.1:8000") as session:
        yield session


def test_complete_mission_replans_without_overlapping_units():
    sim = Simulation(PRESETS["complete"])
    last = {unit.spec.id: unit.position for unit in sim.vehicles.values()}
    for _ in range(120):
        sim.step()
        positions = [unit.position for unit in sim.vehicles.values()]
        assert len(set(positions)) == len(positions)
        for unit in sim.vehicles.values():
            assert sim.city.passable(unit.position)
            previous = last[unit.spec.id]
            assert sum(abs(a - b) for a, b in zip(previous, unit.position)) <= 1
        last = {unit.spec.id: unit.position for unit in sim.vehicles.values()}
        if sim.state == "complete":
            break
    assert sim.state == "complete"
    assert sim.snapshot()["stats"]["rescued"] == 4
    assert any(item["event"] == "replan" for item in sim.events)
    assert sim.city.grid[5][4] == "blocked"


def test_blocking_an_occupied_cell_is_deferred():
    sim = Simulation(PRESETS["basic"])
    event = Incident(position=(1, 5), kind="blockage")
    sim.pending.append(event)
    sim.monitor.update(sim)
    assert sim.city.passable((1, 5))
    sim.step()
    sim.step()
    assert not sim.city.passable((1, 5))


def test_unreachable_victim_completes_with_failure_state():
    sim = Simulation(PRESETS["unreachable"])
    sim.step()
    assert sim.state == "complete"
    assert sim.victim_status["victim_01"] == "unreachable"


def test_api_validation_search_reports_and_scenario_storage(client):
    scene = PRESETS["weighted"].model_dump(mode="json")
    assert client.get("/docs").status_code == 200
    assert "swagger-ui-bundle.js" in client.get("/docs").text
    assert client.get("/api/health").json()["prolog"]
    assert len(client.get("/api/scenarios").json()) == len(PRESETS)
    assert (
        client.post("/api/scenarios/validate", json={**scene, "unknown": "invalid"}).status_code == 422
    )
    bad = {**scene, "grid": [["road"], ["road"], ["road"]]}
    assert client.post("/api/scenarios/validate", json=bad).status_code == 422
    custom = client.post("/api/scenarios", json=scene)
    assert custom.status_code == 201
    assert client.get(f"/api/scenarios/{custom.json()['id']}").json() == scene
    request = {"scenario": scene, "start": [1, 5], "goal": [7, 5], "algorithms": ["ucs", "astar"]}
    result = client.post("/api/search", json=request)
    assert [item["path_cost"] for item in result.json()] == [8, 8]
    assert client.get("/api/reports").json()[0]["kind"] == "search"
    assert "search" in client.get("/api/reports.csv").text
    with sqlite3.connect(storage.DATABASE) as connection:
        assert connection.execute("SELECT count(*) FROM scenarios").fetchone() == (1,)


def test_source_allowlist_body_limit_and_query_validation(client):
    assert client.get("/api/source/astar").json()["function"] == "astar"
    assert client.get("/api/source/main.py").status_code == 404
    assert client.get("/docs-assets/package.json").status_code == 404
    assert client.post("/api/scenarios", content=b" " * 131073).status_code == 413
    scene = PRESETS["prolog"].model_dump(mode="json")
    assert (
        client.post("/api/prolog", json={"scenario": scene, "query": "custom_program"}).status_code
        == 422
    )
    assert (
        client.post("/api/scenarios", json=scene, headers={"Origin": "https://example.com"}).status_code
        == 403
    )


def test_controls_and_actual_websocket_origin_validation(client):
    scene = PRESETS["basic"].model_dump(mode="json")
    assert (
        client.post("/api/simulation", json={"action": "load", "scenario": scene}).json()["state"]
        == "ready"
    )
    assert client.post("/api/simulation", json={"action": "step"}).json()["tick"] == 1
    assert client.post("/api/simulation", json={"action": "pause"}).json()["state"] == "paused"
    assert client.post("/api/simulation", json={"action": "resume"}).json()["state"] == "running"
    assert client.post("/api/simulation", json={"action": "pause"}).json()["state"] == "paused"
    assert client.post("/api/simulation", json={"action": "reset"}).json()["tick"] == 0
    with client.websocket_connect("ws://127.0.0.1:8000/ws", headers={"Origin": ORIGIN}) as socket:
        assert socket.receive_json()["type"] == "simulation"
    with (
        pytest.raises(WebSocketDisconnect),
        client.websocket_connect("ws://127.0.0.1:8000/ws", headers={"Origin": "https://example.com"}),
    ):
        pass


def test_job_deadline_and_cancellation(client):
    from backend.app.algorithms.common import Job, JobCancelled

    with pytest.raises(TimeoutError):
        Job(timeout=0).check()
    job = Job()
    job.cancelled.set()
    with pytest.raises(JobCancelled):
        job.check()
    assert client.post("/api/jobs/00000000-0000-0000-0000-000000000000/cancel").status_code == 404


def test_search_emits_source_linked_websocket_events(client):
    scene = PRESETS["weighted"].model_dump(mode="json")
    with client.websocket_connect("ws://127.0.0.1:8000/ws", headers={"Origin": ORIGIN}) as socket:
        assert socket.receive_json()["type"] == "simulation"
        result = client.post(
            "/api/search",
            json={"scenario": scene, "start": [1, 5], "goal": [7, 5], "algorithms": ["astar"]},
        )
        assert result.status_code == 200
        first = socket.receive_json()
        assert first["type"] == "algorithm"
        assert first["data"]["event"] == "job_started"
        expansion = socket.receive_json()["data"]
        assert expansion["event"] == "expand_node"
        assert expansion["g"] + expansion["h"] == expansion["f"]
        assert expansion["line"] > 0


def test_roster_mutations_validate_occupancy_and_mission_phase(client):
    scene = PRESETS["basic"].model_dump(mode="json")
    client.post("/api/simulation", json={"action": "load", "scenario": scene})
    forbidden = {**scene["vehicles"][0], "position": scene["victims"][0]["position"]}
    assert client.put("/api/vehicles", json={"vehicles": [forbidden]}).status_code == 422
    vehicle = {**scene["vehicles"][0], "available": False}
    assert client.put("/api/vehicles", json={"vehicles": [vehicle]}).status_code == 200
    assert not client.get("/api/vehicles").json()[0]["available"]
    victim = {**scene["victims"][0], "severity": "severe"}
    assert client.put("/api/victims", json={"victims": [victim]}).status_code == 200
    assert client.get("/api/victims").json()[0]["severity"] == "severe"
    client.post("/api/simulation", json={"action": "step"})
    assert client.put("/api/victims", json={"victims": []}).status_code == 409


def test_cancel_reaches_an_active_search_worker(client, monkeypatch):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Event
    from uuid import uuid4

    from backend.app.algorithms.search import SEARCH

    original = SEARCH["bfs"]
    entered, resume = Event(), Event()

    def timed_entry(*args, **kwargs):
        entered.set()
        assert resume.wait(3)
        return original(*args, **kwargs)

    monkeypatch.setitem(SEARCH, "bfs", timed_entry)
    job = str(uuid4())
    with ThreadPoolExecutor(max_workers=1) as pool:
        running = pool.submit(
            client.post,
            "/api/search",
            json={
                "scenario": PRESETS["basic"].model_dump(mode="json"),
                "start": [1, 5],
                "goal": [7, 5],
                "algorithms": ["bfs"],
                "job_id": job,
            },
        )
        try:
            assert entered.wait(3)
            assert client.post(f"/api/jobs/{job}/cancel").status_code == 200
        finally:
            resume.set()
        assert running.result(timeout=3).status_code == 409


def test_central_planning_keeps_units_at_tick_zero_and_holds_for_roadblock(client):
    scenario = PRESETS["central"]
    before = client.post(
        "/api/simulation",
        json={
            "action": "load",
            "scenario": scenario.model_dump(mode="json"),
            "algorithm": "astar",
        },
    ).json()
    response = client.post("/api/simulation", json={"action": "prepare"})
    assert response.status_code == 200
    plan = response.json()
    assert plan["state"] == "planned"
    assert plan["tick"] == 0
    assert len(plan["plans"]) == 3
    assert [unit["position"] for unit in plan["vehicles"]] == [
        unit["position"] for unit in before["vehicles"]
    ]
    assert all(route["trace"] and route["path"] for route in plan["plans"].values())
    assert any(e["event"] == "assignment" for e in plan["events"])
    assert any(e["event"] == "reasoning" for e in plan["events"])
    first = client.post("/api/simulation", json={"action": "step"}).json()
    second = client.post("/api/simulation", json={"action": "step"}).json()
    assert first["vehicles"][0]["position"] == second["vehicles"][0]["position"]
    assert [6, 4] not in second["vehicles"][0]["route"]
    assert any(event["event"] == "hold" for event in second["events"])


@pytest.mark.parametrize("key", ["central", "urban_fire", "earthquake"])
def test_new_city_presets_complete_integrated_rescues(key):
    sim = Simulation(PRESETS[key])
    sim.prepare()
    for _ in range(100):
        sim.step()
        if sim.state == "complete":
            break
    assert sim.snapshot()["stats"]["rescued"] == 4


def test_fire_at_a_building_keeps_it_off_the_road_graph():
    sim = Simulation(PRESETS["central"])
    point = next(
        (x, y) for y, row in enumerate(sim.city.grid) for x, tile in enumerate(row) if tile == "building"
    )
    sim.pending.append(Incident(position=point, kind="fire"))
    sim.monitor.update(sim)
    assert any(event.kind == "fire" and event.position == point for event in sim.active)
    assert not sim.city.passable(point)

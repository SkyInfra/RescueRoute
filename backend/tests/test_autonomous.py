"""Autonomous decisions and motion are checked against the real Park Road pack."""

from time import monotonic, sleep
from uuid import UUID

from fastapi.testclient import TestClient

from backend.app.agents.dispatch_optimization import optimize_dispatch
from backend.app.agents.dispatch_routing import choose_route, compare_routes, valid_route
from backend.app.agents.emergency_orchestrator import Dispatch, EmergencyReport
from backend.app.algorithms.common import ACTIVE_JOB, Job, JobCancelled
from backend.app.geography.network import dataset
from backend.app.geography.scenario import demo_scenario
from backend.app.main import app


def test_autonomous_policy_comparison_and_completion():
    run = Dispatch(EmergencyReport(demonstration=True, category="accident"))
    run.prepare(set(), {})
    assert run.analysis["proof"]["status"] == "proved"
    assert run.mission.status == "moving"
    assert run.allocation["assignments"]
    assert run.hospital
    assert any("Python knowledge base" in decision["algorithm"] for decision in run.timeline)
    stage = run.mission.stages["response"]
    assert len(stage["routes"]) == 5
    assert all(row["trace"][0]["line"] > 0 for row in stage["routes"])
    assert all(
        valid_route(run.mission.graph(), route, stage["start"], stage["goal"])
        for route in stage["routes"]
    )
    assert stage["selected"]["path_cost"] == min(route["path_cost"] for route in stage["routes"])
    run.mission.disrupt("1674164806:5136463888:0", "close")
    assert run.mission.status == "moving"
    assert run.mission.replan["previous"]["edge_ids"] != run.mission.replan["replacement"]["edge_ids"]
    previous = run.mission.position
    run.mission.tick(10)
    assert run.mission.position != previous
    run.mission.tick(1000)
    assert run.mission.status == "complete"
    assert run.mission.traversed > 0
    assert len(run.mission.stages["transport"]["routes"]) == 5


def test_route_validation_and_budget_and_deterministic_non_astar_choice():
    scenario = demo_scenario()
    graph = scenario.conditions.network("time")
    first, end = scenario.units[1].node, scenario.emergencies[1].node
    result = compare_routes(graph, first, end, "edges")
    assert result["selected"]["algorithm"] == "bfs"
    assert choose_route(list(reversed(result["routes"])), "edges") == result["selected"]
    assert not valid_route(graph, result["selected"] | {"edge_ids": ["invalid"]}, first, end)
    limited = compare_routes(graph, first, end, "time", budget=0)
    assert {row["status"] for row in limited["routes"]} == {"execution_limit"}
    job = Job()
    job.cancelled.set()
    token = ACTIVE_JOB.set(job)
    try:
        try:
            compare_routes(graph, first, end, "time")
        except JobCancelled:
            pass
        else:
            raise AssertionError("Cancelled worker ran a search")
    finally:
        ACTIVE_JOB.reset(token)


def test_closure_on_current_edge_holds_in_place_and_reopen_resumes():
    run = Dispatch(EmergencyReport(demonstration=True))
    run.prepare(set(), {})
    mission = run.mission
    mission.tick(1)
    position, offset = mission.position, mission.offset
    assert offset > 0
    first = mission.remaining()["edge_ids"][0]
    mission.disrupt(first, "close")
    assert mission.status == "unreachable"
    mission.tick(10)
    assert mission.position == position and mission.offset == offset
    mission.disrupt(first, "reopen")
    assert mission.status == "moving" and mission.position == position
    mission.tick(1)
    assert mission.position != position


def test_optimization_compares_real_compatible_on_site_visits():
    scenario = demo_scenario()
    data = dataset()
    reports = [
        EmergencyReport(position=data.nodes[incident.node], on_site=True)
        for incident in scenario.emergencies
    ]
    ordered, vehicle, evidence = optimize_dispatch(reports, {})
    assert len(ordered) == 3
    assert vehicle == "medic_01"
    assert evidence["best_cost"] <= evidence["initial_cost"]
    assert len(evidence["results"]) == 2


def test_api_reserves_active_ambulance_and_resolves_failed_allocation():
    def submit(client, **body):
        response = client.post("/api/geo/autonomous", json=body)
        assert response.status_code == 202
        identifier = UUID(hex=response.json()["id"])
        endpoint = f"/api/geo/autonomous/{identifier}"
        stop_at = monotonic() + 10
        while monotonic() < stop_at:
            state = client.get(endpoint).json()
            if state["status"] != "analyzing":
                return endpoint, state
            sleep(0.03)
        raise AssertionError("Autonomous result exceeded test wait")

    with TestClient(app, base_url="http://127.0.0.1:8000") as client:
        first_url, first = submit(client, demonstration=True)
        second_url, second = submit(client, demonstration=True)
        assert first["status"] == second["status"] == "moving"
        assert first["motion"]["vehicle"] != second["motion"]["vehicle"]
        first_stage = first["stages"]["response"]
        trace_url = f"/comparisons/{first_stage['id']}"
        slim = client.get(first_url, params={"traces": False}).json()
        assert slim["stages"]["response"]["id"] == first_stage["id"]
        assert "trace" not in slim["stages"]["response"]["routes"][0]
        saved_trace = client.get(first_url + trace_url).json()
        assert saved_trace == {row["algorithm"]: row["trace"] for row in first_stage["routes"]}
        assert client.get(second_url + trace_url).status_code == 404
        _, third = submit(client, demonstration=True)
        assert third["status"] == "failed"
        assert "No available simulated vehicle" in third["error"]
        for endpoint in (first_url, second_url):
            response = client.post(endpoint + "/control", json={"action": "stop"})
            assert response.json()["status"] == "stopped"
        assert client.get("/api/geo/autonomous-reports?region=park-road").json()


def test_optimized_sequence_automatically_dispatches_next_visit(tmp_path, monkeypatch):
    import asyncio

    from backend.app import storage
    from backend.app.geography.autonomous_api import DispatchService

    monkeypatch.setattr(storage, "DATABASE", tmp_path / "sequence.sqlite3")
    scenario = demo_scenario()
    data = dataset()
    reports = [
        EmergencyReport(position=data.nodes[item.node], on_site=True)
        for item in scenario.emergencies[:2]
    ]
    ordered, unit, evidence = optimize_dispatch(reports, {})

    async def complete_sequence():
        service = DispatchService()
        batch = {"unit": unit, "evidence": evidence, "waiting": ordered[1:]}
        service.batches["park-road"] = batch
        first_view = service.launch(ordered[0], batch=batch)
        first = service.entries[first_view["id"]]
        await first.task
        assert first.view["motion"]["vehicle"] == unit
        urgent_view = service.launch(EmergencyReport(condition="danger", demonstration=True))
        urgent = service.entries[urgent_view["id"]]
        await urgent.task
        assert urgent.view["analysis"]["requirements"]["severity"] == "critical"
        assert urgent.view["motion"]["vehicle"] != unit
        first.dispatch.mission.speed = 10000
        await service.tick(first)
        assert first.view["status"] == "complete"
        second = next(
            entry
            for key, entry in service.entries.items()
            if key not in (first_view["id"], urgent_view["id"])
        )
        await second.task
        assert second.view["status"] == "moving"
        assert second.view["motion"]["vehicle"] == unit
        assert second.view["motion"]["position"] == first.view["motion"]["position"]
        second.dispatch.mission.speed = 10000
        await service.tick(second)
        assert second.view["status"] == "complete"
        assert len(storage.autonomous_report_index("park-road")) == 2
        await service.shutdown()

    asyncio.run(complete_sequence())


def test_route_comparison_progress_groups_and_budget_are_real():
    scenario = demo_scenario()
    start, goal = scenario.units[1].node, scenario.emergencies[0].node
    graph = scenario.conditions.network("time")
    snapshots = []
    result = compare_routes(graph, start, goal, "time", progress=snapshots.append)
    assert {item["status"] for item in snapshots[0]["routes"]} == {"waiting"}
    assert {
        row["algorithm"]
        for update in snapshots
        for row in update["routes"]
        if row["status"] == "computing"
    } == {"bfs", "dfs", "ids", "ucs", "astar"}
    assert snapshots[-1]["routes"] == result["routes"]
    assert all(update["id"] == result["id"] for update in snapshots)
    assert len(result["groups"]) == 2
    assert set(result["ties"]) == {"bfs", "ids", "ucs", "astar"}
    assert (result["start"], result["goal"]) == (start, goal)
    traces = {route["algorithm"]: route["trace"] for route in result["routes"]}
    for algorithm, events in traces.items():
        assert len(events) <= 130
        assert [event["step"] for event in events] == sorted({event["step"] for event in events})
        assert all(event["file"] == f"{algorithm}.py" for event in events)
        assert all(event.get("edge_id") in graph.data.edges for event in events if event.get("edge_id"))
    assert any(event["event"] == "discover" and event["frontier"] for event in traces["bfs"])
    assert any(event["event"] == "backtrack" for event in traces["dfs"])
    assert any(event["event"] == "cutoff" and event["depth_limit"] == 0 for event in traces["ids"])
    assert any(event["event"] == "relax" and event["g"] > 0 for event in traces["ucs"])
    assert all(event["f"] == event["g"] + event["h"] for event in traces["astar"] if "f" in event)
    for group in result["groups"]:
        for algorithm in group["algorithms"]:
            row = next(route for route in result["routes"] if route["algorithm"] == algorithm)
            assert row["valid"] and row["edge_ids"] == group["edge_ids"]
    limited = compare_routes(graph, start, goal, "time", budget=0)
    assert limited["selected"] is None and not limited["groups"]
    assert all(row["status"] == "execution_limit" and not row["valid"] for row in limited["routes"])
    assert all(row["path_cost"] is None for row in limited["routes"])


def test_disconnected_start_has_no_eligible_route_and_keeps_stage_evidence():
    scenario = demo_scenario()
    data = dataset()
    start, goal = scenario.units[1].node, scenario.emergencies[0].node
    blocked = data.view("time", closed=[segment.road.corridor for segment in data.adjacency[start]])
    response = compare_routes(blocked, start, goal, "time")
    assert response["selected"] is None
    assert all(not row["valid"] for row in response["routes"])
    assert not response["groups"]
    assert not valid_route(
        blocked, compare_routes(data.view("time"), start, goal, "time")["selected"], start, goal
    )

    run = Dispatch(EmergencyReport(demonstration=True))
    run.prepare(set(), {})
    old_stage = run.snapshot()["stages"]["response"]
    run.mission.tick(1)
    run.mission.disrupt("1674164806:5136463888:0", "close")
    snapshot = run.snapshot()
    replacement = snapshot["replans"][0]
    assert snapshot["stages"]["response"] == old_stage
    assert replacement["comparison"]["id"] != old_stage["id"]
    assert replacement["comparison"]["prefix_edge"] == snapshot["motion"]["route"]["edge_ids"][0]
    assert replacement["replacement"]["edge_ids"] == snapshot["motion"]["route"]["edge_ids"]


def test_simulated_traffic_reprices_an_active_route_without_moving_the_vehicle():
    run = Dispatch(EmergencyReport(demonstration=True))
    run.prepare(set(), {})
    motion = run.mission
    motion.tick(1)
    position = motion.position
    edge = motion.remaining()["edge_ids"][10]
    motion.disrupt(edge, "heavy")
    replacement = run.snapshot()["replans"][-1]
    assert motion.status == "moving" and motion.position == position
    assert replacement["comparison"]["selected"]["valid"]
    assert replacement["replacement"]["travel_seconds"] > replacement["previous"]["travel_seconds"]
    assert replacement["comparison"]["prefix_edge"] == motion.remaining()["edge_ids"][0]


def test_demo_restore_keeps_manual_closures_and_blocked_route_recovers():
    run = Dispatch(EmergencyReport(demonstration=True, category="accident"))
    run.prepare(set(), {})
    member = run.mission
    roads = run.data.edges
    corridors = {roads[key].road.corridor for key in member.remaining()["edge_ids"]}
    unrelated = next(key for key, edge in roads.items() if edge.road.corridor not in corridors)
    run.disrupt(unrelated, "close")
    assert member.replan_count == 0
    run.demo_disruption(member.unit.id, "roadblock")
    assert len(run.demo_closures) == 1
    blocked = roads[next(iter(run.demo_closures))].road.corridor
    assert all(roads[key].road.corridor != blocked for key in member.remaining()["edge_ids"])
    run.demo_disruption(member.unit.id, "restore")
    assert member.scenario.conditions.closures == [unrelated]
    assert not run.demo_closures
    run.disrupt(unrelated, "reopen")
    position = member.position
    for edge in run.data.adjacency[member.node]:
        run.disrupt(edge.road.id, "close")
    assert member.status == "unreachable"
    assert member.replans[-1]["comparison"]["selected"] is None
    member.tick(2)
    assert member.position == position
    for key in member.scenario.conditions.closures.copy():
        run.disrupt(key, "reopen")
    assert member.status == "moving"
    assert member.position == position


def test_presentation_holds_each_leg_even_with_time_left_at_pickup():
    run = Dispatch(
        EmergencyReport(demonstration=True, category="accident", execution_mode="demonstration")
    )
    run.prepare(set(), {})
    vehicle = run.mission
    for leg in ("response", "transport"):
        assert vehicle.pending_comparison == vehicle.stages[leg]["id"]
        assert vehicle.status == "paused"
        before = vehicle.position
        vehicle.tick(1000)
        assert vehicle.position == before
        vehicle.release()
        assert vehicle.status == "moving"
        vehicle.tick(1000)
    assert vehicle.status == "complete"
    assert len(vehicle.stages) == 2

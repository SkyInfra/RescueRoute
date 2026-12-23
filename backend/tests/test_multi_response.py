"""Real classification, exclusive allocation and vehicle-specific routing on Park Road."""

import pytest

from backend.app.agents.dispatch_policy import dispatch_graph
from backend.app.agents.dispatch_routing import valid_route
from backend.app.agents.emergency_orchestrator import Dispatch, EmergencyReport

SCENE = (73.1579, 33.6501)


def prepare(category, reserved=(), **observations):
    dispatch = Dispatch(EmergencyReport(category=category, position=SCENE, **observations))
    dispatch.prepare(set(reserved), {})
    return dispatch


@pytest.mark.parametrize(
    ("category", "observations", "capabilities"),
    [
        ("medical", {}, {"medical"}),
        ("fire", {"injured": False}, {"firefighting"}),
        ("vehicle_fire", {"injured": False}, {"firefighting"}),
        ("accident", {"injured": True}, {"medical"}),
        ("accident", {"injured": True, "active_fire": True}, {"medical", "firefighting"}),
        ("collapse", {"trapped": True, "injured": True}, {"extrication", "medical"}),
        ("flood", {"flooded": True}, {"water_rescue"}),
        (
            "unknown",
            {"active_fire": True, "trapped": True, "injured": True},
            {"medical", "firefighting", "extrication"},
        ),
    ],
)
def test_capabilities_allocate_proofs_and_complete_real_lifecycles(category, observations, capabilities):
    incident = prepare(category, **observations)
    assert set(incident.analysis["tasks"]) == capabilities
    assert {row["capability"] for row in incident.analysis["prolog"]["bindings"]} == capabilities
    assert all(proof["status"] == "proved" for proof in incident.analysis["proofs"].values())
    assert {unit.capability for unit in incident.responders} == capabilities
    assert len({unit.unit.id for unit in incident.responders}) == len(capabilities)
    for unit in incident.responders:
        comparison = unit.stages["response"]
        assert len(comparison["routes"]) == 5
        assert valid_route(unit.graph(), unit.route, comparison["start"], comparison["goal"])
        assert unit.status == "moving"
        unit.speed = 10000
    incident.tick()
    assert incident.simulation_status() == "complete"
    for unit in incident.responders:
        events = {event["event"] for event in unit.events}
        if unit.unit.kind == "ambulance":
            assert unit.phase == "transport" and "pickup" in events
        else:
            assert "pickup" not in events and "on_site_response" in events


def test_vehicle_restrictions_are_enforced_on_the_same_roads():
    incident = prepare("fire", injured=False)
    engine = incident.responders[0]
    unrestricted = dispatch_graph(incident.scenario, "time", "ambulance")
    service = next(edge for edge in engine.data.edges.values() if edge.road.highway == "service")
    assert unrestricted.allows(service) and not engine.graph().allows(service)
    for route in engine.stages["response"]["routes"]:
        if route["status"] == "found":
            assert all(engine.graph().allows(engine.data.edges[edge]) for edge in route["edge_ids"])


def test_closure_replans_only_the_affected_responder():
    incident = prepare("accident", injured=True, active_fire=True)
    ambulance, engine = incident.responders
    edge = "1674164806:5136463888:0"
    assert edge in ambulance.route["edge_ids"] and edge not in engine.route["edge_ids"]
    before = engine.route
    incident.tick()
    incident.disrupt(edge, "close")
    assert ambulance.replans and ambulance.status == "moving" and edge not in ambulance.route["edge_ids"]
    assert engine.route == before and not engine.replans and engine.status == "moving"


def test_unavailable_resource_results_in_partial_report():
    incident = prepare("accident", reserved={"engine_03"}, injured=True, active_fire=True)
    assert incident.allocation["status"] == "partial"
    assert incident.missing == ["firefighting"]
    assert [unit.unit.kind for unit in incident.responders] == ["ambulance"]
    incident.responders[0].speed = 10000
    incident.tick()
    assert incident.simulation_status() == "partial"
    assert incident.snapshot()["missing_capabilities"] == ["firefighting"]


def test_unknown_report_with_no_evidence_requests_clarification():
    incident = prepare("unknown")
    assert incident.status == "needs_information"
    assert incident.snapshot()["motion"] is None
    assert not incident.responders


@pytest.mark.parametrize("region,position", [("park-road", SCENE), ("swabi", (72.467, 34.13))])
@pytest.mark.parametrize("category", ["medical", "flood"])
def test_every_movement_step_obeys_mission_closures(region, position, category, monkeypatch):
    report = EmergencyReport(
        region=region,
        position=position,
        category=category,
        active_fire=category == "medical",
        injured=category == "medical",
        trapped=category == "medical",
        flooded=category == "flood",
    )
    dispatch = Dispatch(report)
    dispatch.prepare(set(), {})
    assert len(dispatch.responders) == (3 if category == "medical" else 1)
    history = []
    for member in dispatch.responders:

        def track(segment, vehicle=member, locate=member.locate):
            assert vehicle.graph().allows(segment)
            history.append((vehicle.unit.id, vehicle.phase, segment.road.corridor))
            locate(segment)

        monkeypatch.setattr(member, "locate", track)
    dispatch.tick()
    first = dispatch.mission
    edge = first.remaining()["edge_ids"][2]
    road = first.data.edges[edge].road
    reverse = next(
        (s.road.id for s in first.data.adjacency[road.v] if s.road.corridor == road.corridor), edge
    )
    dispatch.disrupt(reverse, "close")
    cursor = len(history)
    for member in dispatch.responders:
        assert not member.graph().allows(member.data.edges[edge])
        if member.status == "moving":
            assert all(
                member.graph().allows(member.data.edges[k]) for k in member.remaining()["edge_ids"]
            )
    for _ in range(1200):
        dispatch.tick()
        if dispatch.simulation_status() != "moving":
            break
    assert history[cursor:]
    assert all(c != road.corridor for _, _, c in history[cursor:])
    assert {unit for unit, _, _ in history[cursor:]} == {m.unit.id for m in dispatch.responders}
    if category == "medical":
        assert any(stage == "transport" for _, stage, _ in history)


def test_stale_route_cannot_enter_closed_second_edge_in_one_tick():
    mission = prepare("medical").mission
    first, second = mission.remaining()["edge_ids"][:2]
    mission.scenario.conditions.closures.append(second)
    mission.tick(1000)
    assert mission.status == "unreachable"
    assert mission.node == mission.data.edges[first].road.v
    assert mission.traversed == pytest.approx(mission.data.edges[first].meters)
    assert not mission.offset


def test_interrupted_replan_already_registered_for_every_responder(monkeypatch):
    dispatch = prepare("medical", injured=True, active_fire=True, trapped=True)
    edge = dispatch.mission.remaining()["edge_ids"][2]

    def interrupt(*args):
        raise TimeoutError

    monkeypatch.setattr(dispatch.mission, "evaluate", interrupt)
    with pytest.raises(TimeoutError):
        dispatch.disrupt(edge, "close")
    assert all(edge in member.scenario.conditions.closures for member in dispatch.responders)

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

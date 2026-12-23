import pytest

from backend.app.geography.scenario import ReasonInput, allocate, demo_scenario, reason


@pytest.fixture
def accident():
    scenario = demo_scenario("swabi").model_copy(deep=True)
    incident = scenario.emergencies[0]
    incident.vehicle_type = "ambulance"
    incident.equipment = "medical"
    incident.people = 2
    scenario.units[0].capacity = 3
    return scenario


def query(scenario, mode):
    return reason(ReasonInput(scenario=scenario, mode=mode, incident="accident_01"))


def check_candidates(scenario, expected):
    for mode in ("eligibility", "recommendations"):
        result = query(scenario, mode)
        vehicles = {row["vehicle"] for row in result["bindings"]} - {"none"}
        assert vehicles == expected
        assert {item["vehicle"] for item in result["blocked"]} == {
            unit.id for unit in scenario.units
        } - expected
    assert set(allocate(scenario)["domains"]["accident_01"]) == expected


def test_swabi_explicit_ambulance(accident):
    check_candidates(accident, {"medic_01"})
    result = query(accident, "eligibility")
    assert result["bindings"] == [{"vehicle": "medic_01", "victim": "accident_01"}]
    assert {"vehicle": "rescue_02", "reasons": ["wrong vehicle type"]} in result["blocked"]
    for mode in ("connections", "reachable_locations"):
        output = query(accident, mode)
        assert output["bindings"] and not output["blocked"]
    assert "medic_01:candidate" in query(accident, "forward")["conclusions"]
    assert query(accident, "backward")["status"] == "proved"


@pytest.mark.parametrize(
    ("field", "value", "cause"),
    [
        ("available", False, "unavailable"),
        ("equipment", ["fire"], "required equipment missing"),
        ("capacity", 1, "insufficient simulated capacity"),
        ("kind", "rescue", "wrong vehicle type"),
    ],
)
def test_no_candidate(accident, field, value, cause):
    setattr(accident.units[0], field, value)
    check_candidates(accident, set())
    result = query(accident, "eligibility")
    assert result["status"] == "no_solution"
    assert {"vehicle": "medic_01", "reasons": [cause]} in result["blocked"]


def test_multiple_candidates_and_csp_only_constraints(accident):
    accident.units[1].kind = "ambulance"
    check_candidates(accident, {"medic_01", "rescue_02"})
    accident.hospital_available = False
    assert len(query(accident, "eligibility")["bindings"]) == 2
    assert not allocate(accident)["domains"]["accident_01"]

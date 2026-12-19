import pytest
from fastapi.testclient import TestClient

from backend.app.knowledge_base import engine
from backend.app.knowledge_base.engine import ENGINE, execute
from backend.app.main import allowed_origins, app
from backend.app.scenarios import PRESETS


def test_native_bindings_without_external_executables(monkeypatch):
    monkeypatch.setenv("PATH", "")
    with TestClient(app, base_url="http://127.0.0.1:8000") as client:
        scenario = PRESETS["prolog"].model_dump(mode="json")
        for query in (
            "capabilities",
            "suitability",
            "eligibility",
            "connections",
            "recommendations",
            "reasons",
            "reachable_locations",
        ):
            response = client.post("/api/prolog", json={"scenario": scenario, "query": query})
            assert response.status_code == 200
            assert "rows" in response.json()
            if query not in {"reasons", "connections"}:
                assert response.json()["rows"]
        assert client.get("/api/health").json()["reasoning_engine"] == ENGINE
        assert client.get("/api/source/prolog_rules").status_code == 200


def test_native_relations_follow_directions_and_require_witnesses():
    facts = [
        ["position", "a", "start"],
        ["position", "b", "finish"],
        ["road", "start", "middle"],
        ["road", "middle", "finish"],
        ["road", "middle", "start"],
        ["simulated_hospital", "allowed", "medical", "available"],
        ["simulated_hospital", "unconfirmed", "medical", "available"],
        ["hospital_requirement", "case", "medical"],
        ["transport_witness", "case", "allowed"],
        ["reported_fact", "injuries"],
        ["response_rule", "help", "medical"],
        ["response_premise", "help", "injuries"],
        ["response_rule", "fire", "firefighting"],
        ["response_premise", "fire", "active_fire"],
    ]
    assert execute("reachable_locations", facts) == [{"from": "a", "to": "b"}]
    assert execute("transport_eligibility", facts) == [{"incident": "case", "hospital": "allowed"}]
    assert execute("response_requirements", facts) == [{"capability": "medical", "rule": "help"}]
    with pytest.raises(ValueError):
        execute("capabilities", [["unexpected_predicate", "item"]])


def test_loopback_origin_aliases_are_scoped_to_frontend_port():
    assert allowed_origins("http://127.0.0.1:5280") == {
        "http://127.0.0.1:5280",
        "http://localhost:5280",
    }
    assert allowed_origins("http://localhost:5173") == {
        "http://127.0.0.1:5173",
        "http://localhost:5173",
    }
    assert allowed_origins("https://example.invalid") == {"https://example.invalid"}


def test_reasoning_deadline_is_enforced(monkeypatch):
    timestamps = iter((10, 15))
    monkeypatch.setattr(engine, "monotonic", lambda: next(timestamps))
    with pytest.raises(RuntimeError, match="deadline|time limit"):
        execute("capabilities", [["equipment", "unit", "medical"]])

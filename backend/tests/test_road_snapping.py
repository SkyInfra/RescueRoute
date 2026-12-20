from itertools import pairwise
from types import SimpleNamespace

import pytest
from fastapi.testclient import TestClient

from backend.app.agents import emergency_orchestrator
from backend.app.agents.emergency_orchestrator import Dispatch, EmergencyReport, snap_emergency
from backend.app.algorithms.search import search
from backend.app.geography.network import Dataset, Extract, Road, dataset, degrees_distance
from backend.app.geography.registry import CITIES
from backend.app.geography.road_snap import with_snaps
from backend.app.geography.scenario import demo_scenario
from backend.app.main import app

SWABI_POINT = (72.5154546, 34.18560245)
ALGORITHMS = ("bfs", "dfs", "ids", "ucs", "astar")


def small_map(two_way=False):
    nodes = {
        "1": (72.0, 34.0),
        "2": (72.01, 34.0),
        "3": (72.02, 34.0),
        "4": (72.005, 33.995),
        "5": (72.005, 34.005),
    }

    def edge(u, v, corridor, highway="secondary"):
        return Road(
            id=f"{u}:{v}:0",
            u=u,
            v=v,
            shape=[nodes[u], nodes[v]],
            length_m=1000,
            speed_kph=36,
            highway=highway,
            name="Test road",
            posted_speed="",
            corridor=corridor * 16,
            oneway=not two_way,
            osm_ways=[1],
        )

    edges = [edge("1", "2", "a"), edge("2", "3", "b"), edge("4", "5", "c", "service")]
    if two_way:
        edges.append(edge("2", "1", "a"))
    return Dataset(Extract(metadata={}, nodes=nodes, edges=edges, facilities=[], features=[], places=[]))


def test_long_segment_split_preserves_costs_direction_and_separate_crossing():
    data = small_map()
    point = (72.005, 34.0)
    with pytest.raises(ValueError, match="vertex"):
        data.snap(point, 250)
    anchor = data.road_locator.project(point, hint="1:2:0")
    view = with_snaps(data, [anchor])
    assert not anchor.at_junction
    assert anchor.position == pytest.approx(point)
    graph = view.view("hazard", penalties={"a" * 16: 12}, traffic={"a" * 16: 2})
    paths = [search(graph, "1", anchor.node, method) for method in ALGORITHMS]
    assert all(route["status"] == "found" and route["path"] == ["1", anchor.node] for route in paths)
    through = search(graph, "1", "2", "astar")
    assert through["path"] == ["1", anchor.node, "2"]
    assert through["distance_m"] == 1000
    assert through["travel_seconds"] == 200
    assert through["path_cost"] == 212
    assert not search(graph, anchor.node, "1", "astar")["path"]
    assert not search(graph, "4", anchor.node, "astar")["path"]
    assert not search(view.view("time", closed={"a" * 16}), "1", anchor.node, "astar")["path"]
    assert anchor.node not in data.nodes


def test_two_way_split_and_junction_and_ineligible_roads():
    data = small_map(two_way=True)
    anchor = data.road_locator.project((72.005, 34.0), hint="1:2:0")
    graph = with_snaps(data, [anchor]).view("time")
    assert search(graph, "2", anchor.node, "astar")["path"] == ["2", anchor.node]
    assert search(graph, anchor.node, "1", "astar")["path"] == [anchor.node, "1"]
    junction = data.road_locator.project(data.nodes["2"])
    assert junction.at_junction and junction.node == "2"
    assert data.road_locator.project((72.005, 34.0), closed={"a" * 16}).edge == "4:5:0"
    with pytest.raises(ValueError, match="open, traversable"):
        data.road_locator.project((72.005, 34.0), closed={"a" * 16}, restrictions=({"service"},))
    with pytest.raises(ValueError, match="250 m"):
        data.road_locator.project((0, 0))


def test_disconnected_road_is_rejected_before_dispatch(monkeypatch):
    base = small_map()
    monkeypatch.setattr(emergency_orchestrator, "dataset", lambda region: base)
    units = [SimpleNamespace(node="1", id="medic_01", kind="ambulance")]
    monkeypatch.setattr(emergency_orchestrator, "roster", lambda *args: SimpleNamespace(units=units))
    with pytest.raises(ValueError, match="no open directed connection"):
        snap_emergency(EmergencyReport(position=(72.005, 34.003), on_site=True))


@pytest.mark.parametrize("city", list(CITIES))
def test_location_validation_in_every_installed_city(city):
    _, region, center = CITIES[city]
    base = dataset(region)
    scene = demo_scenario(region, center)
    point = base.nodes[scene.emergencies[0].node]
    anchor = snap_emergency(EmergencyReport(city=city, region=region, position=point, on_site=True))
    assert anchor.distance_m < 1
    assert anchor.node == scene.emergencies[0].node
    road = max(base.adjacency[anchor.node], key=lambda edge: edge.meters).road
    a, b = max(pairwise(road.shape), key=lambda pair: degrees_distance(*pair))
    midpoint = tuple((x + y) / 2 for x, y in zip(a, b))
    interior = snap_emergency(
        EmergencyReport(city=city, region=region, position=midpoint, on_site=True, road_hint=road.id)
    )
    assert not interior.at_junction
    assert interior.distance_m < 0.1


def test_swabi_report_routes_to_actual_projection_and_invalid_input_creates_no_record():
    with TestClient(app, base_url="http://127.0.0.1:8000") as client:
        scope = "?region=swabi"
        reports = client.get("/api/geo/autonomous-reports" + scope).json()
        body = {"region": "swabi", "position": [0, 0]}
        assert client.post("/api/geo/autonomous-location", json=body).status_code == 422
        assert client.post("/api/geo/autonomous", json=body).status_code == 422
        assert client.get("/api/geo/autonomous" + scope).json() == []
        assert client.get("/api/geo/autonomous-reports" + scope).json() == reports

    report = EmergencyReport(region="swabi", position=SWABI_POINT)
    anchor = snap_emergency(report)
    assert not anchor.at_junction
    mission = Dispatch(report, anchor)
    mission.prepare(set(), {})
    assert mission.status == "moving"
    motion = mission.mission
    response = motion.stages["response"]
    assert response["goal"] == anchor.node
    assert {row["algorithm"] for row in response["routes"]} == set(ALGORITHMS)
    assert all(row["path"][-1] == anchor.node for row in response["routes"] if row["path"])
    motion.tick(10000)
    assert motion.stages["transport"]["start"] == anchor.node
    assert motion.status == "complete"

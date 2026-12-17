"""Local route, scenario, inference, and live mission API over the cached extract."""

import asyncio
import json
from functools import lru_cache
from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, HTTPException, WebSocket, WebSocketDisconnect

from .. import storage
from ..models import Algorithm, Input
from .mission import Mission
from .network import EdgeId, Objective, Position, dataset
from .scenario import (
    OptimizeInput,
    ReasonInput,
    RouteInput,
    Scenario,
    allocate,
    demo_scenario,
    facility_access,
    optimize,
    reason,
    run_routes,
)

mission = None
lock = asyncio.Lock()
reported = False


class MissionInput(Input):
    scenario: Scenario
    algorithm: Algorithm = "astar"
    objective: Objective = "time"


class Snap(Input):
    position: Position


class Control(Input):
    action: Literal["start", "pause", "stop", "step"]


class Closure(Input):
    edge: EdgeId


def feature(identifier, kind, coordinates, properties):
    return {
        "type": "Feature",
        "id": identifier,
        "geometry": {"type": kind, "coordinates": coordinates},
        "properties": properties,
    }


@lru_cache(maxsize=1)
def map_data():
    data = dataset()
    access = facility_access()
    features = list(data.extract.features)
    for edge in data.edges.values():
        road = edge.road
        # The browser draws each physical corridor once and retains the directed IDs for replay.
        features.append(
            feature(
                road.id,
                "LineString",
                road.shape,
                {
                    "kind": "road",
                    "edge": road.id,
                    "corridor": road.corridor,
                    "highway": road.highway,
                    "name": road.name,
                    "oneway": road.oneway,
                },
            )
        )
    facilities = []
    for item in data.facilities.values():
        entry = item.model_dump(mode="json")
        node, meters = access.get(item.id, (None, None))
        entry.update(access_node=node, access_m=meters)
        facilities.append(entry)
        features.append(
            feature(
                item.id,
                "Point",
                item.position,
                {
                    "kind": item.kind,
                    "name": item.name,
                    "facility": item.id,
                },
            )
        )
    for index, place in enumerate(data.extract.places):
        features.append(
            feature(
                f"place-{index}",
                "Point",
                place.position,
                {
                    "kind": "place",
                    "name": place.name,
                },
            )
        )
    return {
        "metadata": data.extract.metadata,
        "nodes": data.nodes,
        "map": {"type": "FeatureCollection", "features": features},
        "roads": {
            key: {
                "u": edge.road.u,
                "v": edge.road.v,
                "shape": edge.road.shape,
                "corridor": edge.road.corridor,
                "name": edge.road.name,
                "length_m": round(edge.meters, 2),
                "travel_seconds": round(edge.seconds, 2),
                "posted_speed": edge.road.posted_speed,
                "speed_kph": edge.road.speed_kph,
                "oneway": edge.road.oneway,
            }
            for key, edge in data.edges.items()
        },
        "facilities": facilities,
    }


async def advance(seconds):
    global reported
    if mission is None:
        return
    mission.tick(seconds)
    if mission.status == "complete" and not reported:
        await asyncio.to_thread(storage.record_report, "geo_mission", mission.snapshot())
        reported = True


async def clock():
    while True:
        await asyncio.sleep(0.12)
        async with lock:
            if mission and mission.status == "moving":
                await advance(2)


def geography_router(compute, origins):
    router = APIRouter(prefix="/api/geo", tags=["Geographical operations"])

    @router.get("/map")
    def get_map():
        return map_data()

    @router.get("/demo")
    def demo():
        return demo_scenario()

    @router.post("/snap")
    async def snap(request: Snap):
        return await compute(dataset().snap, request.position)

    @router.post("/search")
    async def route(request: RouteInput):
        result = await compute(run_routes, request, job_id=request.job_id)
        await asyncio.to_thread(
            storage.record_report,
            "geo_search",
            [
                {k: v for k, v in item.items() if k not in ("trace", "path", "edge_ids")}
                for item in result
            ],
        )
        return result

    @router.post("/allocation")
    async def allocation(scenario: Scenario):
        return await compute(allocate, scenario)

    @router.post("/optimize")
    async def optimization(request: OptimizeInput):
        result = await compute(optimize, request, job_id=request.job_id)
        await asyncio.to_thread(
            storage.record_report,
            "geo_optimization",
            {k: v for k, v in result.items() if k not in ("trace", "legs")},
        )
        return result

    @router.post("/reason")
    async def knowledge(request: ReasonInput):
        return await compute(reason, request)

    @router.post("/mission")
    async def prepare(request: MissionInput):
        global mission, reported
        async with lock:
            mission = await compute(
                Mission, request.scenario.model_copy(deep=True), request.algorithm, request.objective
            )
            reported = False
            return mission.snapshot(trace=True) | {"allocation": mission.allocation}

    @router.get("/mission")
    async def state():
        async with lock:
            return mission.snapshot(trace=True) if mission else None

    @router.post("/mission/control")
    async def control(request: Control):
        async with lock:
            if mission is None:
                raise HTTPException(409, "Prepare a mission first.")
            try:
                if request.action == "step":
                    if mission.status != "moving":
                        mission.control("start")
                    await advance(8)
                    if mission.status == "moving":
                        mission.control("pause")
                else:
                    mission.control(request.action)
            except ValueError as exc:
                raise HTTPException(409, str(exc)) from exc
            return mission.snapshot()

    @router.post("/mission/close")
    async def close(request: Closure):
        async with lock:
            if mission is None:
                raise HTTPException(409, "Prepare a mission first or edit setup closures.")
            await compute(mission.close, request.edge)
            return mission.snapshot(trace=True)

    @router.get("/reports")
    def reports():
        return [entry for entry in storage.reports() if entry["kind"].startswith("geo_")]

    @router.get("/scenarios")
    def scenarios():
        with storage.session() as connection:
            connection.execute(
                "CREATE TABLE IF NOT EXISTS geo_scenarios (id TEXT PRIMARY KEY, body TEXT)"
            )
            return [
                {"id": key, "scenario": json.loads(body)}
                for key, body in connection.execute(
                    "SELECT id,body FROM geo_scenarios ORDER BY rowid DESC LIMIT 50"
                )
            ]

    @router.post("/validate")
    def validate(scenario: Scenario):
        return {"valid": bool(scenario)}

    @router.post("/scenarios", status_code=201)
    def save(scenario: Scenario):
        identifier = uuid4().hex
        with storage.session() as connection:
            connection.execute(
                "CREATE TABLE IF NOT EXISTS geo_scenarios (id TEXT PRIMARY KEY, body TEXT)"
            )
            connection.execute(
                "INSERT INTO geo_scenarios VALUES (?, ?)", (identifier, scenario.model_dump_json())
            )
        return {"id": identifier}

    @router.websocket("/ws")
    async def websocket(socket: WebSocket):
        if socket.headers.get("origin") not in origins:
            await socket.close(code=1008)
            return
        await socket.accept()
        previous = None
        try:
            while True:
                async with lock:
                    current = (id(mission), mission.revision) if mission else None
                    update = mission.snapshot() if mission and current != previous else None
                if update:
                    await asyncio.wait_for(socket.send_json(update), 2)
                previous = current
                try:
                    await asyncio.wait_for(socket.receive_text(), 0.12)
                except TimeoutError:
                    pass
        except (WebSocketDisconnect, TimeoutError, RuntimeError):
            return

    return router

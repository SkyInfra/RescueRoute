"""Local route, scenario, inference, and live mission API over the cached extract."""

import asyncio
import json
from datetime import UTC, datetime
from functools import lru_cache
from gzip import compress
from time import perf_counter
from typing import Literal
from uuid import UUID, uuid4

from fastapi import APIRouter, HTTPException, Query, Response, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from pydantic import Field

from .. import storage
from ..models import Algorithm, Input
from . import history
from .autonomous_api import dispatch_service, mount_autonomous
from .discovery import find, hospitals
from .mission import FleetMission, Mission
from .network import EdgeId, Node, Objective, Position, cached_dataset, dataset, read_pack
from .pack_jobs import PackJobs
from .registry import CITIES, COVERAGE, DEFAULT_REGION, ROOT, Region, catalog, pack_path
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

pack_jobs = PackJobs()
missions = {}
lock = asyncio.Lock()


class MissionInput(Input):
    scenario: Scenario
    fleet: bool = False
    incident: str | None = Field(default=None, max_length=24)
    algorithm: Algorithm = "astar"
    objective: Objective = "time"


class Snap(Input):
    position: Position


class Control(Input):
    action: Literal["start", "pause", "stop", "step", "restart", "speed"]
    speed: Literal[0.5, 1, 2, 4] = 1


class Closure(Input):
    edge: EdgeId
    reopen: bool = False


class GeometryInput(Input):
    edges: list[EdgeId] = Field(max_length=2200)


class HospitalInput(Input):
    scenario: Scenario
    origin: Node


class Intercity(Input):
    origin: Literal["islamabad", "rawalpindi"]
    destination: Literal["islamabad", "rawalpindi"]
    algorithm: Algorithm = "astar"
    objective: Objective = "time"


def feature(identifier, kind, coordinates, properties):
    return {
        "type": "Feature",
        "id": identifier,
        "geometry": {"type": kind, "coordinates": coordinates},
        "properties": properties,
    }


def road_value(segment):
    road = segment.road
    return {
        "u": road.u,
        "v": road.v,
        "shape": road.shape,
        "corridor": road.corridor,
        "name": road.name,
        "length_m": round(segment.meters, 2),
        "travel_seconds": round(segment.seconds, 2),
        "posted_speed": road.posted_speed,
        "speed_kph": road.speed_kph,
        "oneway": road.oneway,
    }


@lru_cache(maxsize=1)
def map_data(region: Region = DEFAULT_REGION):
    data = dataset(region)
    access = facility_access(region)
    features = [item.model_dump(mode="json") for item in data.extract.features]
    seen = set()
    detail = {}
    focus_x, focus_y = COVERAGE[region][2]
    for edge in data.edges.values():
        road = edge.road
        x, y = road.shape[0]
        main = road.highway.removesuffix("_link") in {"motorway", "trunk", "primary", "secondary"}
        central = abs(focus_x - x) < 0.025 and abs(focus_y - y) < 0.025
        if len(data.edges) > 18000 and not (main or central):
            continue
        detail[road.id] = road_value(edge)
        if road.corridor in seen:
            continue
        seen.add(road.corridor)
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
        "metadata": {**data.extract.metadata, "region": region},
        "nodes": data.nodes,
        "map": {"type": "FeatureCollection", "features": features},
        "roads": detail,
        "facilities": facilities,
    }


@lru_cache(maxsize=1)
def compressed_map(region):
    return compress(json.dumps(map_data(region), separators=(",", ":")).encode(), compresslevel=4)


async def advance(mission, seconds):
    await asyncio.to_thread(mission.tick, seconds)
    if mission.status == "complete" and not mission.reported:
        await asyncio.to_thread(storage.record_report, "geo_mission", mission.snapshot())
        mission.reported = True


async def clock():
    while True:
        await asyncio.sleep(0.12)
        async with lock:
            for mission in missions.values():
                if mission.status == "moving":
                    await advance(mission, 2 * mission.speed)


def geography_router(compute, origins):
    router = APIRouter(prefix="/api/geo", tags=["Geographical operations"])

    mount_autonomous(router, missions, pack_jobs, lock)

    async def execute_run(method, request, region, algorithm, job_id=None):
        started = datetime.now(UTC).isoformat()
        clock_start = perf_counter()
        error = None
        try:
            result = await compute(method, request, job_id=job_id, stream=True)
        except HTTPException as exc:
            error = exc
            status = (exc.headers or {}).get("X-Execution-Outcome") or (
                "execution_limit" if exc.status_code == 504 else "failed"
            )
            result = {"status": status, "detail": str(exc.detail), "algorithm": algorithm}
        elapsed = (perf_counter() - clock_start) * 1000
        finished = datetime.now(UTC).isoformat()
        inputs = request.model_dump(mode="json", exclude={"job_id"})
        try:
            version = dataset(region).extract.metadata.get("version", "v4-park-road")
        except (OSError, ValueError) as exc:
            if error:
                raise error from exc
            raise HTTPException(422, "This routing pack is missing or invalid.") from exc
        records = []
        for output in result if isinstance(result, list) else [result]:
            identifier = uuid4().hex
            output.setdefault("compute_ms", elapsed)
            output.setdefault("status", "complete")
            output.setdefault("algorithm", algorithm)
            output.update(execution_id=identifier, dataset_version=version, region=region)
            records.append(
                {
                    "id": identifier,
                    "region": region,
                    "algorithm": output["algorithm"],
                    "started": started,
                    "finished": finished,
                    "status": output["status"],
                    "compute_ms": output["compute_ms"],
                    "input": inputs,
                    "output": output,
                }
            )
        await asyncio.to_thread(history.save, records)
        if error:
            raise error
        return result

    @router.get("/regions")
    def regions():
        return catalog()

    @router.get("/dataset/jobs")
    def dataset_status():
        return pack_jobs.job

    @router.post("/dataset/jobs/{action}", status_code=202)
    async def maintain_dataset(action: Literal["update", "remove", "restore"], region: Region):
        async with lock:
            current = missions.get(region)
            if dispatch_service.active(region):
                raise HTTPException(409, "Stop the autonomous simulation before dataset maintenance.")
            if current and current.status == "moving":
                raise HTTPException(409, "Pause the active mission for this routing region first.")

            def clear():
                cached_dataset.cache_clear()
                facility_access.cache_clear()
                map_data.cache_clear()
                compressed_map.cache_clear()
                missions.pop(region, None)

            try:
                pack_jobs.start(region, action, clear)
            except ValueError as exc:
                raise HTTPException(409, str(exc)) from exc
            return pack_jobs.job

    @router.post("/dataset/cancel")
    async def cancel_dataset():
        pack_jobs.cancel()
        return pack_jobs.job

    @router.get("/overview")
    def overview():
        return FileResponse(
            ROOT / "pakistan-overview.json.gz",
            media_type="application/json",
            headers={"Content-Encoding": "gzip"},
        )

    @router.get("/dataset")
    async def verify(region: Region = DEFAULT_REGION):
        path = pack_path(region)
        if not path.is_file():
            raise HTTPException(404, "No installed routing pack.")
        pack = await compute(read_pack, path, region)
        return {
            **pack.metadata,
            "region": region,
            "bytes": path.stat().st_size,
            "facilities": len(pack.facilities),
        }

    @router.get("/map")
    def get_map(region: Region = DEFAULT_REGION):
        try:
            return Response(
                compressed_map(region),
                media_type="application/json",
                headers={"Content-Encoding": "gzip"},
            )
        except (OSError, ValueError) as exc:
            raise HTTPException(422, "This routing pack is missing or invalid.") from exc

    @router.get("/demo")
    async def demo(region: Region = DEFAULT_REGION, city: str | None = Query(None, max_length=24)):
        selected = CITIES.get(city)
        if city and (not selected or selected[1] != region):
            raise HTTPException(422, "City does not belong to the selected routing region.")
        try:
            await asyncio.to_thread(dataset, region)
        except (OSError, ValueError) as exc:
            raise HTTPException(422, "This routing pack is missing or invalid.") from exc
        return await compute(demo_scenario, region, selected[2] if selected else None)

    @router.post("/snap")
    async def snap(request: Snap, region: Region = DEFAULT_REGION):
        return await compute(lambda: dataset(region).snap(request.position))

    @router.get("/locations")
    async def locations(q: str = Query(min_length=2, max_length=100), region: Region = DEFAULT_REGION):
        if not q.strip():
            return []
        return await compute(find, region, q)

    @router.post("/geometry")
    async def geometry(request: GeometryInput, region: Region = DEFAULT_REGION):
        data = dataset(region)
        return {key: road_value(data.edges[key]) for key in request.edges if key in data.edges}

    @router.get("/street-detail")
    def street_detail(
        west: float, south: float, east: float, north: float, region: Region = DEFAULT_REGION
    ):
        if not (
            -180 <= west < east <= 180
            and -90 <= south < north <= 90
            and east - west <= 0.12
            and north - south <= 0.12
        ):
            raise HTTPException(422, "Zoom further in for detailed local streets.")
        data = dataset(region)
        rows = {}
        for node in data.nodes_between(west, south, east, north):
            for edge in data.adjacency[node]:
                rows[edge.road.id] = road_value(edge) | {"highway": edge.road.highway}
                if len(rows) == 9000:
                    return rows
        return rows

    @router.post("/hospitals")
    async def ranked_hospitals(request: HospitalInput):
        return await compute(hospitals, request.scenario, request.origin)

    @router.post("/search")
    async def route(request: RouteInput):
        result = await execute_run(run_routes, request, request.region, "search", request.job_id)
        await asyncio.to_thread(
            storage.record_report,
            "geo_search",
            [
                {k: v for k, v in item.items() if k not in ("trace", "path", "edge_ids")}
                for item in result
            ],
        )
        return result

    @router.post("/intercity")
    async def intercity(request: Intercity):
        if request.origin == request.destination:
            raise HTTPException(422, "Select two different cities in the shared metropolitan pack.")

        def route_between():
            data = dataset("metro")
            start = data.snap(CITIES[request.origin][2], 1500)[0]
            goal = data.snap(CITIES[request.destination][2], 1500)[0]
            inputs = RouteInput(
                region="metro",
                start=start,
                goal=goal,
                objective=request.objective,
                algorithms=[request.algorithm],
            )
            return inputs

        inputs = await compute(route_between)
        values = await execute_run(run_routes, inputs, "metro", request.algorithm)
        return {
            "origin": request.origin,
            "destination": request.destination,
            "start": inputs.start,
            "goal": inputs.goal,
            "route": values[0],
        }

    @router.post("/allocation")
    async def allocation(scenario: Scenario, job_id: UUID | None = None):
        return await execute_run(allocate, scenario, scenario.region, "csp", job_id)

    @router.post("/optimize")
    async def optimization(request: OptimizeInput):
        result = await execute_run(
            optimize, request, request.scenario.region, request.algorithm, request.job_id
        )
        await asyncio.to_thread(
            storage.record_report,
            "geo_optimization",
            {k: v for k, v in result.items() if k not in ("trace", "legs")},
        )
        return result

    @router.post("/reason")
    async def knowledge(request: ReasonInput, job_id: UUID | None = None):
        return await execute_run(reason, request, request.scenario.region, request.mode, job_id)

    @router.post("/mission")
    async def prepare(request: MissionInput):
        region = request.scenario.region
        async with lock:
            if pack_jobs.busy(region):
                raise HTTPException(409, "Wait for maintenance on this routing region to finish.")
            if dispatch_service.active(region):
                raise HTTPException(
                    409, "Stop autonomous simulations in this region before manual dispatch."
                )
            discard = None
            if region not in missions and len(missions) >= 3:
                discard = next(
                    (key for key, entry in missions.items() if entry.status != "moving"), None
                )
                if discard is None:
                    raise HTTPException(
                        409, "Pause one of the three moving missions before preparing another."
                    )
            scenario = request.scenario.model_copy(deep=True)
            if request.incident is not None:
                chosen = next(
                    (item for item in scenario.emergencies if item.id == request.incident), None
                )
                if chosen is None:
                    raise HTTPException(422, "Select an emergency in the current scenario.")
                scenario.emergencies.remove(chosen)
                scenario.emergencies.insert(0, chosen)
            mission = await compute(
                FleetMission if request.fleet else Mission,
                scenario,
                request.algorithm,
                request.objective,
            )
            mission.speed, mission.reported = 1, False
            if discard is not None:
                del missions[discard]
            missions[region] = mission
            return mission.snapshot(trace=True) | {"allocation": mission.allocation}

    @router.get("/mission")
    async def state(region: Region = DEFAULT_REGION):
        async with lock:
            mission = missions.get(region)
            return mission.snapshot(trace=True) if mission else None

    @router.post("/mission/control")
    async def control(request: Control, region: Region = DEFAULT_REGION):
        async with lock:
            if request.action in {"start", "restart", "step"} and dispatch_service.active(region):
                raise HTTPException(
                    409, "Stop autonomous simulations in this region before manual dispatch."
                )
            if request.action in {"start", "restart", "step"} and pack_jobs.busy(region):
                raise HTTPException(409, "Wait for maintenance on this routing region to finish.")
            mission = missions.get(region)
            if mission is None:
                raise HTTPException(409, "Prepare a mission first.")
            try:
                if request.action == "step":
                    if mission.status != "moving":
                        mission.control("start")
                    await advance(mission, 8)
                    if mission.status == "moving":
                        mission.control("pause")
                elif request.action == "speed":
                    mission.speed = request.speed
                    if not isinstance(mission, FleetMission):
                        mission.revision += 1
                elif request.action == "restart":
                    replacement = await compute(
                        type(mission), mission.scenario, mission.algorithm, mission.objective
                    )
                    replacement.speed, replacement.reported = mission.speed, False
                    missions[region] = mission = replacement
                else:
                    mission.control(request.action)
            except ValueError as exc:
                raise HTTPException(409, str(exc)) from exc
            return mission.snapshot()

    @router.post("/mission/close")
    async def close(request: Closure, region: Region = DEFAULT_REGION):
        async with lock:
            mission = missions.get(region)
            if mission is None:
                raise HTTPException(409, "Prepare a mission first or edit setup closures.")
            await compute(mission.reopen if request.reopen else mission.close, request.edge)
            return mission.snapshot(trace=True)

    @router.get("/reports")
    def reports(region: Region = DEFAULT_REGION):
        return [
            entry
            for entry in storage.reports()
            if entry["kind"].startswith("geo_")
            and (entry["result"][0] if isinstance(entry["result"], list) else entry["result"]).get(
                "region", DEFAULT_REGION
            )
            == region
        ]

    @router.get("/history")
    def previous_runs(region: Region = DEFAULT_REGION):
        return history.list_runs(region)

    @router.get("/history.csv")
    def export_runs(region: Region = DEFAULT_REGION):
        return Response(
            history.csv_text(region),
            media_type="text/csv",
            headers={"Content-Disposition": "attachment; filename=rescueroute-executions.csv"},
        )

    @router.get("/history/{identifier}")
    def previous_run(identifier: UUID, region: Region = DEFAULT_REGION):
        item = history.read(identifier, region)
        if item is None:
            raise HTTPException(404, "No execution in this region with that identifier.")
        return item

    @router.delete("/history/{identifier}")
    def remove_run(identifier: UUID, region: Region = DEFAULT_REGION):
        history.erase(region, identifier)
        return {"deleted": True}

    @router.delete("/history")
    def remove_all_runs(region: Region = DEFAULT_REGION):
        history.erase(region)
        return {"deleted": True}

    @router.get("/scenarios")
    def scenarios(region: Region = DEFAULT_REGION):
        with storage.session() as connection:
            connection.execute(
                "CREATE TABLE IF NOT EXISTS geo_scenarios (id TEXT PRIMARY KEY, body TEXT)"
            )
            return [
                {"id": key, "scenario": json.loads(body)}
                for key, body in connection.execute(
                    "SELECT id,body FROM geo_scenarios ORDER BY rowid DESC LIMIT 50"
                )
                if json.loads(body).get("region", DEFAULT_REGION) == region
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
    async def websocket(socket: WebSocket, region: Region = DEFAULT_REGION):
        if socket.headers.get("origin") not in origins:
            await socket.close(code=1008)
            return
        await socket.accept()
        previous = None
        try:
            while True:
                async with lock:
                    mission = missions.get(region)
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

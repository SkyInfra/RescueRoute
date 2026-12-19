"""RescueRoute local API with worker offload and serialized mission mutations."""

import asyncio
import copy
import csv
import inspect
import io
import os
from collections import deque
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from time import perf_counter
from typing import Annotated, Literal
from uuid import UUID, uuid4

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import FileResponse, JSONResponse, Response
from pydantic import Field, StringConstraints, ValidationError
from starlette.concurrency import run_in_threadpool
from starlette.middleware.trustedhost import TrustedHostMiddleware

from . import storage
from .agents.dispatch_policy import analyze as dispatch_analysis
from .agents.dispatch_routing import compare_routes
from .agents.optimization_agent import OptimizationAgent
from .agents.reasoning_agent import ReasoningAgent
from .algorithms.common import ACTIVE_JOB, TRACE_OBSERVER, Job, JobCancelled
from .algorithms.csp import solve_csp
from .algorithms.genetic_algorithm import genetic_algorithm
from .algorithms.hill_climbing import hill_climbing
from .algorithms.search import SEARCH, search
from .expert_system.backward_chaining import backward_chaining
from .expert_system.forward_chaining import forward_chaining
from .geography.api import clock as geo_clock
from .geography.api import geography_router, pack_jobs
from .geography.autonomous_api import dispatch_service
from .geography.mission import Mission as GeographicMission
from .geography.scenario import allocate as geo_allocate
from .knowledge_base import prolog_bridge
from .knowledge_base.engine import ENGINE
from .models import Algorithm, City, Incident, Input, Point, Scenario, Vehicle, Victim
from .scenarios import CATALOG, PRESETS
from .simulation import Simulation


def allowed_origins(configured):
    # Permit both loopback spellings for the same configured port only.
    from urllib.parse import urlsplit

    origins = {configured}
    parsed = urlsplit(configured)
    if (
        parsed.scheme == "http"
        and parsed.hostname in {"localhost", "127.0.0.1"}
        and parsed.port
        and configured == f"http://{parsed.hostname}:{parsed.port}"
    ):
        origins.update(f"http://{host}:{parsed.port}" for host in ("localhost", "127.0.0.1"))
    return origins


ORIGINS = allowed_origins(os.getenv("RESCUEROUTE_ORIGIN", "http://127.0.0.1:5173"))
SOURCE_FILES = {
    **SEARCH,
    "csp": solve_csp,
    "hill_climbing": hill_climbing,
    "genetic_algorithm": genetic_algorithm,
    "forward_chaining": forward_chaining,
    "backward_chaining": backward_chaining,
    "prolog_bridge": prolog_bridge.execute,
    "dispatch_analysis": dispatch_analysis,
    "dispatch_routes": compare_routes,
    "geo_mission": GeographicMission.plan,
    "geo_allocation": geo_allocate,
}
SWAGGER = Path(__file__).resolve().parents[2] / "frontend/node_modules/swagger-ui-dist"
SWAGGER_ASSETS = {"swagger-ui-bundle.js", "swagger-ui.css", "favicon-32x32.png"}
state = Simulation(PRESETS["central"])
mission_lock = asyncio.Lock()
jobs = asyncio.Semaphore(2)
active_jobs = {}
journal = deque(maxlen=180)
sequence = 0
mission_logged = False


class LimitBody:
    """Read mutations into a bounded buffer even when no length header is supplied."""

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope["method"] not in ("POST", "PUT", "PATCH", "DELETE"):
            return await self.app(scope, receive, send)
        headers = dict(scope.get("headers", []))
        origin = headers.get(b"origin")
        if origin and origin.decode("latin-1") not in ORIGINS:
            return await JSONResponse({"detail": "Origin is not allowed."}, 403)(scope, receive, send)
        data = bytearray()
        while True:
            packet = await receive()
            if packet["type"] == "http.disconnect":
                return
            data.extend(packet.get("body", b""))
            if len(data) > 131072:
                return await JSONResponse({"detail": "Request exceeds 128 KiB."}, 413)(
                    scope, receive, send
                )
            if not packet.get("more_body"):
                break
        delivered = False

        async def replay():
            nonlocal delivered
            if delivered:
                return await receive()
            delivered = True
            return {"type": "http.request", "body": bytes(data), "more_body": False}

        return await self.app(scope, replay, send)


async def advance():
    global mission_logged
    await run_in_threadpool(state.step)
    if state.state == "complete" and not mission_logged:
        await run_in_threadpool(storage.record_report, "mission", state.snapshot())
        mission_logged = True


async def clock_loop():
    while True:
        await asyncio.sleep(0.48 / state.speed)
        async with mission_lock:
            if state.state == "running":
                await advance()


@asynccontextmanager
async def lifespan(_app):
    tasks = [
        asyncio.create_task(clock_loop()),
        asyncio.create_task(geo_clock()),
        asyncio.create_task(dispatch_service.run_clock()),
    ]
    try:
        yield
    finally:
        await pack_jobs.shutdown()
        await dispatch_service.shutdown()
        for task in tasks:
            task.cancel()
        for task in tasks:
            with suppress(asyncio.CancelledError):
                await task


app = FastAPI(title="RescueRoute", version="1.0.0", lifespan=lifespan, docs_url=None, redoc_url=None)
app.add_middleware(LimitBody)
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(ORIGINS),
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["Content-Type"],
)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])


class SearchInput(Input):
    job_id: UUID = Field(default_factory=uuid4)
    scenario: Scenario
    start: Point
    goal: Point
    algorithms: list[Algorithm] = Field(default_factory=lambda: ["astar"], min_length=1, max_length=5)
    max_depth: int = Field(default=16, ge=0, le=48)


class OptimizeInput(Input):
    job_id: UUID = Field(default_factory=uuid4)
    scenario: Scenario
    algorithm: Literal["hill_climbing", "genetic_algorithm"] = "hill_climbing"
    population: int = Field(default=24, ge=4, le=80)
    generations: int = Field(default=24, ge=1, le=80)
    mutation: float = Field(default=0.2, ge=0, le=1)
    crossover: float = Field(default=0.8, ge=0, le=1)
    seed: int = Field(default=42, ge=0, le=2147483647)


class PrologInput(Input):
    scenario: Scenario
    query: Literal[
        "suitability",
        "eligibility",
        "connections",
        "recommendations",
        "reasons",
        "capabilities",
        "reachable_locations",
    ]


class ExpertInput(Input):
    scenario: Scenario
    mode: Literal["forward", "backward", "prolog"]
    goal: Annotated[str, StringConstraints(pattern=r"^[a-z0-9_:]{1,60}$")] | None = None


class VehicleRoster(Input):
    vehicles: list[Vehicle] = Field(max_length=12)


class VictimRoster(Input):
    victims: list[Victim] = Field(max_length=12)


class SimulationInput(Input):
    action: Literal["load", "prepare", "start", "pause", "resume", "stop", "reset", "step", "configure"]
    scenario: Scenario | None = None
    algorithm: Algorithm | None = None
    speed: int | None = Field(default=None, ge=1, le=5)


def add_event(event):
    global sequence
    sequence += 1
    journal.append({"sequence": sequence, **event})


async def compute(method, *args, job_id=None, stream=False):
    job_id = job_id or uuid4()
    if job_id in active_jobs:
        raise HTTPException(409, "This AI job is already active.")
    if jobs.locked():
        raise HTTPException(429, "Two AI jobs are already running. Try again shortly.")
    async with jobs:
        loop = asyncio.get_running_loop()
        job = Job()
        active_jobs[job_id] = job
        job_token = ACTIVE_JOB.set(job)
        trace_token = TRACE_OBSERVER.set(
            (lambda event: loop.call_soon_threadsafe(add_event, {"job_id": str(job_id), **event}))
            if stream
            else None
        )

        def calculate():
            job.check()
            result = method(*args)
            job.check()
            return result

        try:
            return await run_in_threadpool(calculate)
        except JobCancelled as exc:
            raise HTTPException(409, str(exc), headers={"X-Execution-Outcome": "cancelled"}) from exc
        except TimeoutError as exc:
            raise HTTPException(504, str(exc)) from exc
        except ValueError as exc:
            raise HTTPException(422, str(exc)) from exc
        except RuntimeError as exc:
            raise HTTPException(503, str(exc)) from exc
        finally:
            ACTIVE_JOB.reset(job_token)
            TRACE_OBSERVER.reset(trace_token)
            active_jobs.pop(job_id, None)


@app.post("/api/jobs/{job_id}/cancel")
async def cancel_job(job_id: UUID):
    job = active_jobs.get(job_id)
    if job is None:
        raise HTTPException(404, "No active AI job with that identifier.")
    job.cancelled.set()
    return {"status": "cancelling"}


@app.get("/docs", include_in_schema=False)
def swagger():
    return get_swagger_ui_html(
        openapi_url="/openapi.json",
        title="RescueRoute API",
        swagger_js_url="/docs-assets/swagger-ui-bundle.js",
        swagger_css_url="/docs-assets/swagger-ui.css",
        swagger_favicon_url="/docs-assets/favicon-32x32.png",
    )


@app.get("/docs-assets/{name}", include_in_schema=False)
def swagger_asset(name: str):
    if name not in SWAGGER_ASSETS or not (SWAGGER / name).is_file():
        raise HTTPException(404, "Documentation asset unavailable.")
    return FileResponse(SWAGGER / name)


@app.get("/api/health")
def health():
    return {"service": "rescueroute", "status": "online", "prolog": True, "reasoning_engine": ENGINE}


@app.get("/api/scenarios")
def scenarios():
    return [{"id": key, "name": name, "description": desc} for key, name, desc in CATALOG] + [
        {"id": key, "name": item["name"], "description": item["description"]}
        for key, item in storage.read_scenarios()
    ]


@app.get("/api/scenarios/{identifier}")
def get_scenario(identifier: Annotated[str, StringConstraints(pattern=r"^[a-z0-9_]{1,40}$")]):
    if identifier in PRESETS:
        return PRESETS[identifier]
    item = storage.read_scenarios(identifier)
    if item is None:
        raise HTTPException(404, "Scenario not found.")
    return item


@app.post("/api/scenarios", status_code=201)
def create_scenario(scenario: Scenario):
    identifier = f"custom_{uuid4().hex}"
    storage.save_scenario(identifier, scenario)
    return {"id": identifier, "scenario": scenario}


@app.post("/api/scenarios/validate")
def validate(scenario: Scenario):
    return scenario


@app.get("/api/simulation")
async def simulation():
    async with mission_lock:
        return state.snapshot(include_trace=True)


@app.get("/api/simulation/scenario")
async def simulation_scenario():
    async with mission_lock:
        return state.scenario.model_copy(deep=True)


@app.post("/api/simulation")
async def control(request: SimulationInput):
    global state, mission_logged
    async with mission_lock:
        match request.action:
            case "load" | "reset":
                if request.action == "load" and request.scenario is None:
                    raise HTTPException(422, "A scenario is required to load a mission.")
                state = Simulation(
                    request.scenario or state.scenario, request.algorithm or state.algorithm
                )
                mission_logged = False
            case "prepare":
                if state.tick or state.state != "ready":
                    raise HTTPException(409, "Reset the mission before planning another set of routes.")
                candidate = copy.deepcopy(state)
                if request.algorithm:
                    candidate.algorithm = request.algorithm
                await compute(candidate.prepare)
                state = candidate
                return state.snapshot(include_trace=True)
            case "start" | "resume":
                if state.state not in ("ready", "planned", "paused", "running"):
                    raise HTTPException(409, "Reset the mission before restarting.")
                state.state = "running"
            case "pause":
                if state.state == "running":
                    state.state = "paused"
            case "step":
                if state.state not in ("ready", "planned", "paused"):
                    raise HTTPException(409, "Pause or reset before advancing a single step.")
                state.state = "paused"
                await advance()
            case "stop":
                if state.state != "complete":
                    state.state = "stopped"
        if request.algorithm and request.algorithm != state.algorithm:
            state.algorithm = request.algorithm
            state.revision += 1
        if request.speed:
            state.speed = request.speed
        return state.snapshot()


async def replace_roster(roster):
    global state
    async with mission_lock:
        if state.tick or state.state != "ready":
            raise HTTPException(409, "Reset the mission before changing its roster.")
        try:
            scenario = Scenario.model_validate(state.scenario.model_dump() | roster.model_dump())
        except ValidationError as exc:
            raise HTTPException(422, exc.errors(include_context=False, include_url=False)) from exc
        speed = state.speed
        state = Simulation(scenario, state.algorithm)
        state.speed = speed
        return state.snapshot()


@app.get("/api/vehicles")
async def vehicle_list():
    async with mission_lock:
        return state.snapshot()["vehicles"]


@app.put("/api/vehicles")
async def update_vehicles(roster: VehicleRoster):
    return await replace_roster(roster)


@app.get("/api/victims")
async def victim_list():
    async with mission_lock:
        return state.snapshot()["victims"]


@app.put("/api/victims")
async def update_victims(roster: VictimRoster):
    return await replace_roster(roster)


@app.post("/api/incidents")
async def incident(request: Incident):
    async with mission_lock:
        if not state.city.contains(request.position) or len(state.pending) + len(state.active) >= 100:
            raise HTTPException(422, "Incident is outside the city or the incident limit was reached.")
        state.pending.append(request)
        state.monitor.update(state)
        return state.snapshot()


@app.post("/api/search")
async def run_search(request: SearchInput):
    def calculate():
        city = City(request.scenario)
        return [
            search(city, request.start, request.goal, name, request.max_depth)
            for name in dict.fromkeys(request.algorithms)
        ]

    add_event({"event": "job_started", "kind": "search", "job_id": str(request.job_id)})
    results = await compute(calculate, job_id=request.job_id, stream=True)
    for result in results:
        add_event(
            {
                "event": "job_finished",
                "kind": "search",
                "job_id": str(request.job_id),
                "run_id": result["run_id"],
                "algorithm": result["algorithm"],
                "status": result["status"],
            }
        )
    summaries = [{k: v for k, v in result.items() if k not in ("trace", "path")} for result in results]
    await run_in_threadpool(storage.record_report, "search", summaries)
    return results


@app.post("/api/optimization")
async def optimize(request: OptimizeInput):
    result = await compute(
        lambda: OptimizationAgent().decide(
            request.scenario,
            request.algorithm,
            **request.model_dump(exclude={"scenario", "algorithm", "job_id"}),
        ),
        job_id=request.job_id,
    )
    await run_in_threadpool(
        storage.record_report,
        "optimization",
        {k: v for k, v in result.items() if k not in {"trace", "route_legs"}},
    )
    return result


@app.post("/api/csp")
async def csp(scenario: Scenario):
    result = await compute(
        solve_csp, City(scenario), scenario.vehicles, scenario.victims, scenario.hospital_capacity
    )
    await run_in_threadpool(
        storage.record_report, "allocation", {k: v for k, v in result.items() if k != "trace"}
    )
    return result


@app.post("/api/prolog")
async def query(request: PrologInput):
    facts = prolog_bridge.scenario_facts(request.scenario)
    rows = await compute(prolog_bridge.execute, request.query, facts)
    return {
        "rows": rows,
        "facts": facts,
        "source": {
            name: (prolog_bridge.ROOT / name).read_text(encoding="utf-8")
            for name in ("facts.pl", "rules.pl", "expert.pl")
        },
    }


@app.post("/api/expert")
async def expert(request: ExpertInput):
    started = perf_counter()
    result = await compute(ReasoningAgent().decide, request.scenario, request.mode, request.goal)
    result["compute_ms"] = (perf_counter() - started) * 1000
    if request.mode == "prolog":
        result["conclusion_count"] = len(result["rows"])
    else:
        result["rule_count"] = sum(
            event["event"] in ("rule_fired", "rule_proved") for event in result["trace"]
        )
    return result


@app.get("/api/source/{algorithm}")
def source(algorithm: str):
    if algorithm == "prolog_rules":
        file = prolog_bridge.ROOT / "rules.pl"
        return {"source": file.read_text(encoding="utf-8"), "file": file.name, "function": "reachable/2"}
    function = SOURCE_FILES.get(algorithm)
    if function is None:
        raise HTTPException(404, "Source file is outside the approved list.")
    file = inspect.getsourcefile(function)
    with open(file, encoding="utf-8") as handle:
        return {"source": handle.read(), "file": os.path.basename(file), "function": function.__name__}


@app.get("/api/reports")
def report_list():
    return storage.reports()


@app.get("/api/reports.csv")
def report_csv():
    stream = io.StringIO()
    writer = csv.writer(stream)
    writer.writerow(
        (
            "kind",
            "created_utc",
            "algorithm",
            "status",
            "path_cost",
            "expanded",
            "compute_ms",
            "best_cost",
            "rescued",
            "mission_ticks",
            "backtracks",
        )
    )
    for report in storage.reports():
        payload = report["result"]
        for result in payload if isinstance(payload, list) else [payload]:
            writer.writerow(
                (
                    report["kind"],
                    report["created"],
                    result.get("algorithm"),
                    result.get("status", result.get("state")),
                    result.get("path_cost"),
                    result.get("expanded"),
                    result.get("compute_ms"),
                    result.get("best_cost"),
                    result.get("stats", {}).get("rescued"),
                    result.get("tick"),
                    result.get("backtracks"),
                )
            )
    return Response(
        stream.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="rescueroute-reports.csv"'},
    )


@app.websocket("/ws")
async def updates(socket: WebSocket):
    if socket.headers.get("origin") not in ORIGINS:
        await socket.close(code=1008)
        return
    await socket.accept()
    cursor = sequence
    previous = None
    try:
        while True:
            async with mission_lock:
                snapshot = copy.deepcopy(state.snapshot())
            if snapshot != previous:
                previous = snapshot
                await asyncio.wait_for(socket.send_json({"type": "simulation", "data": snapshot}), 2)
            for event in list(journal):
                if event["sequence"] > cursor:
                    await asyncio.wait_for(socket.send_json({"type": "algorithm", "data": event}), 2)
                    cursor = event["sequence"]
            try:
                # The fastest simulation tick lasts 96 ms. Keep live frames closer
                # than one tick so the map can follow cardinal movement.
                await asyncio.wait_for(
                    socket.receive_text(), 0.06 if snapshot["state"] == "running" else 0.25
                )
            except TimeoutError:
                pass
    except (WebSocketDisconnect, TimeoutError, RuntimeError):
        return


app.include_router(geography_router(compute, ORIGINS))

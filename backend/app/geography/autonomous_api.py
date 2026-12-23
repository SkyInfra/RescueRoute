"""Local, bounded autonomous mission lifecycle and report endpoints."""

import asyncio
from contextlib import asynccontextmanager
from typing import Literal
from uuid import UUID, uuid4

from fastapi import HTTPException
from pydantic import Field
from starlette.concurrency import run_in_threadpool

from .. import storage
from ..agents.dispatch_optimization import optimize_dispatch
from ..agents.dispatch_policy import response_roster
from ..agents.emergency_orchestrator import Dispatch, EmergencyReport, snap_emergency
from ..algorithms.common import ACTIVE_JOB, Job, JobCancelled
from ..models import Input
from .network import EdgeId
from .registry import Region

WORKERS = asyncio.Semaphore(2)

ACTIVE = {"analyzing", "moving", "paused", "unreachable"}
TERMINAL = {
    "complete",
    "partial",
    "failed",
    "stopped",
    "cancelled",
    "execution_limit",
    "unassigned",
    "needs_information",
}


class Supervise(Input):
    action: Literal["pause", "resume", "stop", "speed"]
    speed: Literal[1, 2, 4] = 2


class Disruption(Input):
    edge: EdgeId
    action: Literal["close", "reopen", "heavy", "normal"]


class DemoDisruption(Input):
    action: Literal["roadblock", "restore"]
    vehicle: str = Field(min_length=1, max_length=100)


class OnSiteBatch(Input):
    reports: list[EmergencyReport] = Field(min_length=2, max_length=5)


class ResetSimulation(Input):
    confirm: Literal[True]


def without_traces(value):
    """Keep polling snapshots small. Full reports still carry their original evidence."""
    if isinstance(value, dict):
        return {key: without_traces(item) for key, item in value.items() if key != "trace"}
    if isinstance(value, list):
        return [without_traces(item) for item in value]
    return value


def comparisons(report):
    progress = report.get("progress", {}).get("comparison")
    yield progress
    yield report.get("last_comparison")
    for responder in [report, *report.get("responders", [])]:
        yield from responder.get("stages", {}).values()
        yield from (replan.get("comparison") for replan in responder.get("replans", []))


def overview(view):
    batch = view["batch"]
    return {
        **{key: view[key] for key in ("id", "status", "report", "incident_position")},
        "batch": {"id": batch["id"], "stop": batch["stop"]} if batch else None,
    }


class DispatchEntry:
    def __init__(self, report, location=None):
        self.dispatch = Dispatch(report, location)
        self.region = report.region
        self.view = self.dispatch.snapshot()
        self.lock = asyncio.Lock()
        self.job = Job(12)
        self.task = None
        self.speed = None
        self.work_revision = 0
        self.released = set()

    def observe(self):
        loop = asyncio.get_running_loop()
        revision = self.work_revision

        def publish(stage, comparison):
            if revision != self.work_revision:
                return
            self.view = self.view | {"progress": {"stage": stage, "comparison": comparison}}

        self.dispatch.on_progress = lambda stage, comparison: loop.call_soon_threadsafe(
            publish, stage, comparison
        )

    def update(self):
        self.work_revision += 1
        self.dispatch.on_progress = None
        self.view = self.dispatch.snapshot()
        return self.view


@asynccontextmanager
async def worker(job):
    async with WORKERS:
        token = ACTIVE_JOB.set(job)
        try:
            job.check()
            yield
        finally:
            ACTIVE_JOB.reset(token)


class DispatchService:
    def __init__(self):
        self.entries = {}
        self.tasks = set()
        self.positions = {}
        self.map_positions = {}
        self.batches = {}
        self.parked = {}

    def active(self, region):
        return region in self.batches or any(
            entry.region == region and entry.view["status"] in ACTIVE for entry in self.entries.values()
        )

    def find(self, identifier):
        entry = self.entries.get(identifier.hex)
        if not entry:
            raise HTTPException(404, "No active or recent simulation with that ID.")
        return entry

    async def publish(self, entry):
        dispatch = entry.dispatch
        if dispatch.responders and dispatch.status not in TERMINAL:
            dispatch.status = dispatch.simulation_status()
        for member in dispatch.responders:
            key = member.unit.id
            if key in entry.released or member.status not in TERMINAL:
                continue
            entry.released.add(key)
            self.map_positions.setdefault(entry.region, {})[key] = member.snapshot()["position"]
            if member.offset:
                self.parked.setdefault(entry.region, set()).add(key)
            else:
                self.positions.setdefault(entry.region, {})[key] = getattr(
                    member.data, "anchors", {}
                ).get(member.node, member.node)
        view = entry.update()
        if dispatch.status in TERMINAL and not dispatch.persisted:
            batch = self.batches.get(entry.region)
            if batch and dispatch.batch:
                if dispatch.status == "complete" and batch["waiting"]:
                    batch["speed"] = dispatch.mission.speed
                    self.launch(batch["waiting"].pop(0), batch=batch, continuation=True)
                else:
                    self.batches.pop(entry.region, None)
            await run_in_threadpool(storage.record_report, "autonomous_mission", view)
            dispatch.persisted = True
        return view

    async def prepare(self, entry, reserved):
        async with entry.lock:
            entry.observe()
            try:
                async with worker(entry.job):
                    await run_in_threadpool(
                        entry.dispatch.prepare, reserved, self.positions.get(entry.region, {}).copy()
                    )
                entry.job.check()
                if entry.speed is not None and entry.dispatch.responders:
                    entry.dispatch.control("speed", entry.speed)
                if entry.dispatch.status == "unreachable":
                    entry.dispatch.fail(
                        "No suitable response route completed within the configured limits."
                    )
            except JobCancelled:
                entry.dispatch.fail("The simulated dispatch was cancelled.", "cancelled")
            except TimeoutError:
                entry.dispatch.fail(
                    "Dispatch analysis exceeded its computation budget.", "execution_limit"
                )
            except (OSError, ValueError, RuntimeError) as exc:
                entry.dispatch.fail(str(exc))
            await self.publish(entry)

    def reserved(self, region, include_batch=True):
        units = {
            responder["id"]
            for entry in self.entries.values()
            if entry.region == region and entry.view["status"] in ACTIVE
            for responder in entry.view["responders"]
            if responder["motion"]["status"] in ACTIVE
        }
        units.update(self.parked.get(region, ()))
        regional_batch = self.batches.get(region)
        if include_batch and regional_batch and "unit" in regional_batch:
            units.add(regional_batch["unit"])
        return units

    def launch(self, report, batch=None, continuation=False, location=None):
        regional_batch = self.batches.get(report.region)
        if regional_batch is not None and batch is None and "unit" not in regional_batch:
            raise HTTPException(409, "Wait for the on-site optimization to reserve its vehicle.")
        if sum(entry.view["status"] in ACTIVE for entry in self.entries.values()) >= 4:
            raise HTTPException(409, "Four active simulations are already running.")
        if (
            not continuation
            and sum(entry.view["status"] == "analyzing" for entry in self.entries.values()) >= 2
        ):
            raise HTTPException(429, "Two reports are already being analyzed. Try again shortly.")
        if not continuation and any(
            entry.region == report.region and entry.view["status"] == "analyzing"
            for entry in self.entries.values()
        ):
            raise HTTPException(409, "Wait for the current report to finish assigning its resource.")
        reserved = self.reserved(report.region, include_batch=batch is None)
        entry = DispatchEntry(report, location)
        if batch is not None:
            evidence = batch["evidence"]
            batch.setdefault("id", uuid4().hex)
            entry.speed = batch.get("speed")
            entry.dispatch.batch = {
                **evidence,
                "id": batch["id"],
                "stop": len(evidence["sequence"]) - len(batch["waiting"]),
            }
            entry.dispatch.event(
                "Optimization",
                "Hill Climbing and Genetic Algorithm",
                "Chosen by measured visit cost among complete, compatible sequences.",
                selected=evidence["selected"],
                output=evidence,
            )
            entry.dispatch.batch_unit = batch["unit"]
            entry.update()
        key = entry.dispatch.id
        self.entries[key] = entry
        while len(self.entries) > 24:
            old = next(
                identifier
                for identifier, item in self.entries.items()
                if item.view["status"] in TERMINAL
            )
            del self.entries[old]
        entry.task = asyncio.create_task(self.prepare(entry, reserved))
        self.tasks.add(entry.task)
        entry.task.add_done_callback(self.tasks.discard)
        return entry.view

    async def tick(self, entry):
        async with entry.lock:
            dispatch = entry.dispatch
            if dispatch.status != "moving":
                return
            entry.observe()
            try:
                async with worker(Job(10)):
                    await run_in_threadpool(dispatch.tick)
            except (OSError, ValueError, RuntimeError, TimeoutError) as exc:
                dispatch.fail(str(exc), "execution_limit" if isinstance(exc, TimeoutError) else "failed")
            await self.publish(entry)

    async def run_clock(self):
        while True:
            await asyncio.sleep(0.15)
            moving = [entry for entry in self.entries.values() if entry.view["status"] == "moving"]
            await asyncio.gather(*(self.tick(entry) for entry in moving if not entry.lock.locked()))

    async def shutdown(self):
        for entry in self.entries.values():
            entry.job.cancelled.set()
        await asyncio.gather(*self.tasks, return_exceptions=True)
        self.entries.clear()
        self.positions.clear()
        self.map_positions.clear()
        self.batches.clear()
        self.parked.clear()

    async def reset_region(self, region):
        batch = self.batches.get(region)
        if batch is not None and "unit" not in batch:
            raise HTTPException(409, "Wait for the regional optimization to finish before resetting.")
        self.batches.pop(region, None)
        entries = [(key, entry) for key, entry in self.entries.items() if entry.region == region]
        for _, entry in entries:
            entry.job.cancelled.set()
        for key, entry in entries:
            async with entry.lock:
                if entry.dispatch.status not in TERMINAL:
                    entry.dispatch.fail("The supervisor reset the classroom simulation.", "cancelled")
                    await self.publish(entry)
                self.entries.pop(key, None)
        self.positions.pop(region, None)
        self.map_positions.pop(region, None)
        self.parked.pop(region, None)


dispatch_service = DispatchService()


def mount_autonomous(router, legacy_missions, pack_jobs, legacy_lock):
    async def validate_location(report):
        try:
            async with worker(Job(8)):
                return await run_in_threadpool(
                    snap_emergency,
                    report,
                    dispatch_service.positions.get(report.region, {}).copy(),
                )
        except (OSError, ValueError, TimeoutError) as exc:
            raise HTTPException(504 if isinstance(exc, TimeoutError) else 422, str(exc)) from exc

    @router.post("/autonomous-location")
    async def preview_location(report: EmergencyReport):
        if report.position is None:
            raise HTTPException(422, "Select an emergency location on the map first.")
        return (await validate_location(report)).display()

    @router.post("/autonomous", status_code=202)
    async def report_emergency(report: EmergencyReport):
        async with legacy_lock:
            legacy = legacy_missions.get(report.region)
            if pack_jobs.busy(report.region):
                raise HTTPException(409, "Wait for regional dataset maintenance to finish.")
            if legacy and legacy.status in {"moving", "paused", "held", "ready"}:
                raise HTTPException(409, "Stop the manual simulation in this region first.")
            location = await validate_location(report) if report.position is not None else None
            return dispatch_service.launch(report, location=location)

    @router.post("/autonomous/on-site-sequence", status_code=202)
    async def submit_sequence(request: OnSiteBatch):
        region = request.reports[0].region
        if any(
            item.region != region or not item.on_site or item.position is None
            for item in request.reports
        ):
            raise HTTPException(422, "All on-site reports need map positions in the same region.")
        async with legacy_lock:
            legacy = legacy_missions.get(region)
            if (
                pack_jobs.busy(region)
                or dispatch_service.active(region)
                or region in dispatch_service.batches
            ):
                raise HTTPException(
                    409, "Finish the active regional operation before queuing a sequence."
                )
            if legacy and legacy.status in {"moving", "paused", "held", "ready"}:
                raise HTTPException(409, "Stop the manual simulation in this region first.")
            dispatch_service.batches[region] = {"waiting": []}
        try:
            async with worker(Job(9)):
                reports, unit, evidence = await run_in_threadpool(
                    optimize_dispatch, request.reports, dispatch_service.positions.get(region, {}).copy()
                )
            if unit in dispatch_service.parked.get(region, ()):
                raise ValueError("The compatible simulated vehicle was stopped between intersections.")
            batch = {"unit": unit, "evidence": evidence, "waiting": reports[1:]}
            dispatch_service.batches[region] = batch
            return dispatch_service.launch(reports[0], batch=batch)
        except (OSError, ValueError, TimeoutError, HTTPException) as exc:
            dispatch_service.batches.pop(region, None)
            if isinstance(exc, HTTPException):
                raise
            raise HTTPException(504 if isinstance(exc, TimeoutError) else 422, str(exc)) from exc

    @router.get("/autonomous-status")
    async def response_status(region: Region):
        try:
            scenario = await run_in_threadpool(response_roster, region)
        except (OSError, ValueError) as exc:
            raise HTTPException(422, str(exc)) from exc
        reserved = dispatch_service.reserved(region)
        return {
            "active_incidents": sum(
                entry.region == region and entry.view["status"] in ACTIVE
                for entry in dispatch_service.entries.values()
            ),
            "available_responders": sum(
                unit.available and unit.id not in reserved for unit in scenario.units
            ),
        }

    @router.get("/autonomous")
    def list_emergencies(region: Region):
        return [
            overview(entry.view)
            for entry in reversed(tuple(dispatch_service.entries.values()))
            if entry.region == region
        ]

    @router.get("/autonomous-map")
    async def autonomous_map(region: Region):
        missions = []
        outcomes = []
        for entry in reversed(tuple(dispatch_service.entries.values())):
            view = entry.view
            if entry.region != region:
                continue
            if view["status"] not in ACTIVE:
                if len(outcomes) < 12:
                    outcomes.append(overview(view))
                continue
            responders = []
            for member in view["responders"]:
                motion = member["motion"]
                route = None if motion.get("pending_comparison") else motion.get("route")
                responders.append(
                    {
                        "id": member["id"],
                        "type": member["type"],
                        "motion": {
                            **{
                                key: motion[key] for key in ("position", "bearing", "status", "closures")
                            },
                            "remaining": {"travel_seconds": motion["remaining"]["travel_seconds"]},
                            "route": {"edge_ids": motion["remaining"]["edge_ids"]} if route else None,
                        },
                    }
                )
            missions.append(
                {
                    **overview(view),
                    "position": view["incident_position"] or view["report"]["position"],
                    "routing_geometry": view["routing_geometry"],
                    "responders": responders,
                }
            )
        return {
            "missions": missions,
            "outcomes": outcomes,
            "positions": dispatch_service.map_positions.get(region, {}),
        }

    @router.post("/autonomous-reset")
    async def reset_autonomous(request: ResetSimulation, region: Region):
        async with legacy_lock:
            await dispatch_service.reset_region(region)
        return {"status": "reset"}

    def mission_report(identifier: UUID):
        entry = dispatch_service.entries.get(identifier.hex)
        if entry:
            return entry.view
        report = storage.autonomous_report(identifier.hex)
        if not report:
            raise HTTPException(404, "No simulation report with that ID.")
        return report

    @router.get("/autonomous/{identifier}")
    def read_emergency(identifier: UUID, traces: bool = True):
        report = mission_report(identifier)
        return report if traces else without_traces(report)

    @router.get("/autonomous/{identifier}/comparisons/{comparison_id}")
    def read_route_trace(identifier: UUID, comparison_id: UUID):
        for comparison in comparisons(mission_report(identifier)):
            if comparison and comparison.get("id") == comparison_id.hex:
                return {row["algorithm"]: row["trace"] for row in comparison["routes"] if "trace" in row}
        raise HTTPException(404, "No route comparison with that ID in this mission.")

    @router.get("/autonomous-reports")
    def saved_emergencies(region: Region):
        return storage.autonomous_report_index(region)

    @router.post("/autonomous/{identifier}/presented/{comparison_id}")
    async def finish_presentation(identifier: UUID, comparison_id: UUID):
        entry = dispatch_service.find(identifier)
        async with entry.lock:
            dispatch = entry.dispatch
            if dispatch.status not in TERMINAL:
                for member in dispatch.responders:
                    if member.pending_comparison == comparison_id.hex:
                        member.release()
                        return without_traces(await dispatch_service.publish(entry))
            raise HTTPException(409, "This calculation is no longer awaiting presentation.")

    @router.post("/autonomous/{identifier}/control")
    async def control_emergency(identifier: UUID, request: Supervise):
        entry = dispatch_service.find(identifier)
        if request.action == "stop" and entry.view["status"] == "analyzing":
            entry.job.cancelled.set()
            return entry.view
        async with entry.lock:
            dispatch = entry.dispatch
            if not dispatch.responders or dispatch.status in TERMINAL:
                raise HTTPException(409, "There is no running mission to supervise.")
            try:
                action = "start" if request.action == "resume" else request.action
                dispatch.control(action, request.speed)
                if action != "speed":
                    dispatch.event(
                        "Mission monitoring",
                        "Operator supervision",
                        f"Supervisor requested {request.action}.",
                        status=dispatch.simulation_status(),
                    )
            except ValueError as exc:
                raise HTTPException(409, str(exc)) from exc
            return await dispatch_service.publish(entry)

    @router.post("/autonomous/{identifier}/disrupt")
    async def disrupt_emergency(identifier: UUID, request: Disruption | DemoDisruption):
        entry = dispatch_service.find(identifier)
        async with entry.lock:
            dispatch = entry.dispatch
            if not dispatch.mission or dispatch.status in TERMINAL:
                raise HTTPException(409, "There is no active route to disrupt.")
            entry.observe()
            try:
                async with worker(Job(11)):
                    if isinstance(request, DemoDisruption):
                        await run_in_threadpool(
                            dispatch.demo_disruption, request.vehicle, request.action
                        )
                    else:
                        await run_in_threadpool(dispatch.disrupt, request.edge, request.action)
            except ValueError as exc:
                entry.update()
                raise HTTPException(422, str(exc)) from exc
            except TimeoutError as exc:
                for member in dispatch.responders:
                    if member.status in {"moving", "paused"} and any(
                        not member.graph().allows(member.data.edges[edge])
                        for edge in member.remaining()["edge_ids"]
                    ):
                        member.status = "unreachable"
                        member.pending_comparison = None
                dispatch.event(
                    "Mission monitoring",
                    "Execution budget",
                    "Replanning reached its limit. The vehicle is held.",
                    status="held",
                )
                await dispatch_service.publish(entry)
                raise HTTPException(
                    504, "Road analysis timed out. Check the current route and closures."
                ) from exc
            return await dispatch_service.publish(entry)

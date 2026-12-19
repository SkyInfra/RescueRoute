"""One local dataset maintenance process with observable progress and cancellation."""

import asyncio
import json
import os
import signal
import subprocess
import sys
from pathlib import Path


class PackJobs:
    def __init__(self):
        self.process = None
        self.task = None
        self.job = {"phase": "idle"}
        self.cancelled = False

    def busy(self, region):
        return bool(self.task and not self.task.done() and self.job.get("region") == region)

    def start(self, region, action, on_done):
        if self.task and not self.task.done():
            raise ValueError("A dataset operation is already running.")
        if region == "park-road":
            raise ValueError("The bundled Park Road classroom pack is kept available.")
        self.job = {"region": region, "action": action, "phase": "starting"}
        self.cancelled = False
        self.task = asyncio.create_task(self.run(region, action, on_done))

    async def run(self, region, action, on_done):
        try:
            self.process = await asyncio.create_subprocess_exec(
                sys.executable,
                "-m",
                "scripts.manage_regions",
                action,
                region,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.STDOUT,
                cwd=Path(__file__).resolve().parents[3],
                **(
                    {"creationflags": subprocess.CREATE_NEW_PROCESS_GROUP}
                    if os.name == "nt"
                    else {"start_new_session": True}
                ),
            )
            if self.cancelled:
                self.signal()
            last_error = ""
            while line := await self.process.stdout.readline():
                message = line.decode("utf-8", "replace").strip()
                if message.startswith("{"):
                    try:
                        progress = json.loads(message)
                        if isinstance(progress, dict) and "phase" in progress:
                            self.job.update(progress)
                    except ValueError:
                        continue
                elif message:
                    last_error = message[:250]
            code = await self.process.wait()
            if self.cancelled:
                self.job["phase"] = "cancelled"
            elif code:
                self.job.update(phase="failed", detail=last_error)
            else:
                self.job["phase"] = "complete"
                on_done()
        except (OSError, ValueError) as exc:
            self.job.update(phase="failed", detail=str(exc)[:250])
        finally:
            self.process = None

    def signal(self):
        if self.process and self.process.returncode is None:
            try:
                if os.name == "nt":
                    # Maintenance can spawn map-build children. Cancel its owned tree on Windows.
                    subprocess.Popen(
                        ["taskkill.exe", "/PID", str(self.process.pid), "/T", "/F"],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                    )
                else:
                    os.killpg(self.process.pid, signal.SIGTERM)
            except ProcessLookupError:
                pass
            except OSError:
                if self.process.returncode is None:
                    self.process.terminate()

    def cancel(self):
        if self.task and not self.task.done():
            self.cancelled = True
            self.job["phase"] = "cancelling"
            self.signal()

    async def shutdown(self):
        self.cancel()
        if self.task:
            await self.task

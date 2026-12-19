"""Setup and supervise the local RescueRoute services on macOS and Windows."""

import argparse
import json
import os
import shutil
import socket
import subprocess
import sys
import threading
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import ProxyHandler, build_opener

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
RUN = ROOT / ".run"
PYTHON = ROOT / (".venv/Scripts/python.exe" if os.name == "nt" else ".venv/bin/python")
VITE = FRONTEND / "node_modules/vite/bin/vite.js"
STOP = RUN / "portable-stop"
ADDRESS = RUN / "portable-address.json"
BACKEND_LOG = RUN / "portable-server.log"
FRONTEND_LOG = RUN / "portable-web.log"
OPENER = build_opener(ProxyHandler({}))


def executable(name):
    program = shutil.which(name)
    if not program:
        raise RuntimeError(f"{name} is required. Install Node.js with npm and add it to PATH.")
    return program


def npm():
    return executable("npm.cmd" if os.name == "nt" else "npm")


def run(command, cwd=ROOT):
    subprocess.run(command, cwd=cwd, check=True)


def setup():
    if not PYTHON.is_file():
        run([sys.executable, "-m", "venv", str(ROOT / ".venv")])
    node = executable("node")
    package_manager = npm()
    ver = subprocess.check_output([node, "--version"], text=True).strip().lstrip("v")
    major, minor = map(int, ver.split(".")[:2])
    if (major, minor) < (22, 12):
        raise RuntimeError("Install Node.js 22.12 or newer (an actively supported LTS release).")
    run([str(PYTHON), "-m", "pip", "install", "-r", "requirements.txt"])
    run([package_manager, "ci"], cwd=FRONTEND)
    print("Setup complete. Start RescueRoute to use the bundled offline maps.")


def verify():
    executable("node")
    npm()
    if not VITE.is_file():
        raise RuntimeError("Frontend dependencies are missing. Run setup.")
    from backend.app.knowledge_base.engine import ENGINE, execute
    from scripts import regions

    geography = ROOT / "data/geography"
    packs = [
        "islamabad.json",
        "pakistan-overview.json.gz",
        *(f"{key}.json.gz" for key in regions.REGIONS),
    ]
    missing = [name for name in packs if not (geography / name).is_file()]
    if missing:
        raise RuntimeError(
            f"Missing bundled datasets: {', '.join(missing)}. Re-extract the submission ZIP."
        )
    if execute("capabilities", [["equipment", "test_unit", "medical"]]) != [
        {"vehicle": "test_unit", "equipment": "medical"}
    ]:
        raise RuntimeError("The native reasoning engine failed its startup check.")
    print(f"Python {sys.version.split()[0]}; {ENGINE}; {len(packs)} bundled geographical files.")


def port(name, fallback):
    value = int(os.environ.get(name, fallback))
    if not 1 <= value <= 65535:
        raise ValueError(f"{name} must be a TCP port between 1 and 65535.")
    return value


def listening_ports():
    return port("RESCUEROUTE_API_PORT", 8000), port("RESCUEROUTE_WEB_PORT", 5173)


def service_lock():
    from filelock import FileLock

    return FileLock(RUN / "portable-service.lock")


def running():
    from filelock import Timeout

    try:
        with service_lock().acquire(timeout=0):
            return False
    except Timeout:
        return True


def check_ports(ports):
    if len(set(ports)) != len(ports):
        raise ValueError("Frontend and API must use different ports.")
    for number in ports:
        with socket.socket() as listener:
            if os.name != "nt":
                listener.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
            try:
                listener.bind(("127.0.0.1", number))
            except OSError as exc:
                raise RuntimeError(
                    f"Port {number} is in use. Stop the older instance or set "
                    "RESCUEROUTE_API_PORT and RESCUEROUTE_WEB_PORT."
                ) from exc


def healthy(web_port):
    try:
        with OPENER.open(f"http://127.0.0.1:{web_port}/api/health", timeout=0.6) as response:
            result = json.load(response)
        return result.get("service") == "rescueroute" and bool(result.get("reasoning_engine"))
    except (OSError, URLError, ValueError):
        return False


def service_address():
    try:
        return json.loads(ADDRESS.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return None


def start():
    verify()
    if running():
        address = service_address()
        if address and healthy(address["web"]):
            print(f"RescueRoute is already running at http://127.0.0.1:{address['web']}.")
            return
        raise RuntimeError("The current instance is unavailable. Check the logs or run stop.")
    api_port, web_port = listening_ports()
    check_ports((api_port, web_port))
    STOP.unlink(missing_ok=True)
    ADDRESS.unlink(missing_ok=True)
    options = (
        {"creationflags": subprocess.DETACHED_PROCESS | subprocess.CREATE_NEW_PROCESS_GROUP}
        if os.name == "nt"
        else {"start_new_session": True}
    )
    with BACKEND_LOG.open("wb") as log:
        process = subprocess.Popen(
            [str(PYTHON), "-u", "-m", "scripts.launcher", "_serve"],
            cwd=ROOT,
            stdin=subprocess.DEVNULL,
            stdout=log,
            stderr=subprocess.STDOUT,
            **options,
        )
    deadline = time.monotonic() + 45
    while process.poll() is None and time.monotonic() < deadline:
        if running() and healthy(web_port):
            print(f"Frontend  http://127.0.0.1:{web_port}\nBackend   http://127.0.0.1:{api_port}")
            return
        time.sleep(0.2)
    STOP.touch()
    for log_file in (BACKEND_LOG, FRONTEND_LOG):
        if log_file.is_file():
            print(
                f"{log_file.name}:\n"
                + "\n".join(log_file.read_text(encoding="utf-8", errors="replace").splitlines()[-12:])
            )
    raise RuntimeError(
        "RescueRoute could not start. See .run/portable-server.log and .run/portable-web.log."
    )


def serve():
    import uvicorn

    api_port, web_port = listening_ports()
    with service_lock().acquire(timeout=0):
        os.environ["RESCUEROUTE_ORIGIN"] = f"http://127.0.0.1:{web_port}"
        pending_address = ADDRESS.with_suffix(".tmp")
        pending_address.write_text(json.dumps({"api": api_port, "web": web_port}), encoding="utf-8")
        pending_address.replace(ADDRESS)
        environment = {**os.environ, "RESCUEROUTE_BACKEND_PORT": str(api_port)}
        server = uvicorn.Server(
            uvicorn.Config(
                "backend.app.main:app",
                host="127.0.0.1",
                port=api_port,
                loop="asyncio",
                timeout_graceful_shutdown=4,
            )
        )
        with FRONTEND_LOG.open("wb") as log:
            frontend = subprocess.Popen(
                [
                    executable("node"),
                    str(VITE),
                    "--host",
                    "127.0.0.1",
                    "--strictPort",
                    "--port",
                    str(web_port),
                ],
                cwd=FRONTEND,
                stdin=subprocess.DEVNULL,
                stdout=log,
                stderr=subprocess.STDOUT,
                env=environment,
            )

            def watch():
                while not STOP.exists() and frontend.poll() is None:
                    time.sleep(0.2)
                server.should_exit = True

            thread = threading.Thread(target=watch, daemon=True)
            thread.start()
            try:
                server.run()
            finally:
                if frontend.poll() is None:
                    frontend.terminate()
                    try:
                        frontend.wait(timeout=5)
                    except subprocess.TimeoutExpired:
                        frontend.kill()
                        frontend.wait()


def stop():
    if not running():
        print("RescueRoute is stopped.")
        return
    STOP.touch()
    deadline = time.monotonic() + 25
    while running() and time.monotonic() < deadline:
        time.sleep(0.2)
    if running():
        raise RuntimeError("Shutdown did not finish. See .run/portable-server.log.")
    print("RescueRoute stopped.")


def status():
    if not running():
        print("RescueRoute is stopped.")
        return
    address = service_address()
    if address is None:
        print("RescueRoute is starting.")
        return
    state = "running" if healthy(address["web"]) else "starting or unavailable"
    print(f"RescueRoute is {state} at http://127.0.0.1:{address['web']}.")


def test():
    run([str(PYTHON), "-m", "pytest"])
    run([str(PYTHON), "-m", "ruff", "check", "backend", "scripts/launcher.py"])
    for action in ("lint", "format", "test", "build", "e2e"):
        run([npm(), "run", action], cwd=FRONTEND)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "action",
        nargs="?",
        default="status",
        choices=("setup", "verify", "start", "stop", "status", "test", "_serve"),
    )
    action = parser.parse_args().action
    os.environ.setdefault("PYTHONUTF8", "1")
    if sys.version_info[:2] not in {(3, 12), (3, 14)}:
        raise RuntimeError("Use Python 3.14 or 3.12 for this project's locked dependency set.")
    if action == "setup":
        setup()
        return
    if not PYTHON.is_file():
        if action in {"stop", "status"}:
            print("RescueRoute is stopped. Run setup to install dependencies.")
            return
        raise RuntimeError("The project environment is missing. Run setup.")
    if Path(sys.prefix) != PYTHON.parent.parent:
        run([str(PYTHON), "-m", "scripts.launcher", action])
        return
    RUN.mkdir(exist_ok=True)
    if action == "_serve":
        serve()
        return
    if action in {"start", "stop"}:
        from filelock import FileLock

        with FileLock(RUN / "portable-control.lock", timeout=65):
            {"start": start, "stop": stop}[action]()
    else:
        {"verify": verify, "status": status, "test": test}[action]()


if __name__ == "__main__":
    sys.path.insert(0, str(ROOT))
    try:
        main()
    except (RuntimeError, ValueError, OSError, subprocess.CalledProcessError) as error:
        sys.exit(f"RescueRoute: {error}")

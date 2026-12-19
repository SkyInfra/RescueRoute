import subprocess
import sys

from filelock import FileLock

from scripts import launcher


def test_status_is_available_while_lifecycle_lock_is_held():
    launcher.RUN.mkdir(exist_ok=True)
    with FileLock(launcher.RUN / "portable-control.lock", timeout=2):
        result = subprocess.run(
            [sys.executable, "-m", "scripts.launcher", "status"],
            cwd=launcher.ROOT,
            timeout=4,
            capture_output=True,
            text=True,
            check=True,
        )
    assert "RescueRoute is " in result.stdout

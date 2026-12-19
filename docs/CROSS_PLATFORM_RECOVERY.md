# Cross-platform startup and recovery

## Installation and commands

Prerequisites are CPython **3.14** (or **3.12**) and **Node.js 22.12 or newer** with npm. Use a supported Node LTS. Install Google Chrome for the end-to-end suite. Initial dependency installation needs access to Python and npm package registries. Runtime uses bundled map files, local SQLite and the loopback interface. Prolog lessons run through the shared Python knowledge base. Windows uses the native Python launcher and Node, and requires no changes to PowerShell execution policy.

On macOS Apple Silicon, Homebrew users can install prerequisites with `brew install python@3.14 node`. From the project root, run the commands for the action you intend.

| Action | macOS | Windows 11 and PowerShell 5.1 |
| --- | --- | --- |
| Setup | `./scripts/rescueroute setup` | `.\scripts\rescueroute.cmd setup` |
| Verify dependencies and map files | `./scripts/rescueroute verify` | `.\scripts\rescueroute.cmd verify` |
| Start | `./scripts/rescueroute start` | `.\scripts\rescueroute.cmd start` |
| Status | `./scripts/rescueroute status` | `.\scripts\rescueroute.cmd status` |
| Stop | `./scripts/rescueroute stop` | `.\scripts\rescueroute.cmd stop` |
| Tests | `./scripts/rescueroute test` | `.\scripts\rescueroute.cmd test` |

The Windows PowerShell wrappers in `scripts` use the same launcher. The test suite starts its own services, using API port 8001 and frontend port 5174 by default. For tests on other ports, use `RESCUEROUTE_TEST_API_PORT` and `RESCUEROUTE_TEST_WEB_PORT`.

Open [the application](http://127.0.0.1:5173/) or [its health endpoint](http://127.0.0.1:5173/api/health). Both local browser spellings are accepted on the configured frontend port. For a port conflict, stop the older instance or choose alternate ports before starting.

```bash
RESCUEROUTE_API_PORT=8070 RESCUEROUTE_WEB_PORT=5270 ./scripts/rescueroute start
```

```powershell
$env:RESCUEROUTE_API_PORT = '8070'
$env:RESCUEROUTE_WEB_PORT = '5270'
.\scripts\rescueroute.cmd start
```

A copied pre-existing `.venv` or `node_modules` can contain machine-specific executables. Use a clean extraction and run setup on that computer. The new supervisor uses its own lock files and `.run/portable-server.log` and `.run/portable-web.log`. An older version's listener can still occupy a default port and requires its own shutdown command or an alternate port. The existing maps under `data/geography` are all included. If a file is missing, re-extract the archive or see [geographical data recovery](GEOGRAPHICAL_DATA.md).

After a restart interrupts an active autonomous simulation, use **Report Emergency** to begin a new run. The original tab shows a recovery message, and completed reports are available in the mission history.

## Observed failure modes

- **macOS origin rejection.** The original backend log showed `WebSocket /api/geo/ws?region=park-road` returning 403, and API mutations were rejected. On the original local startup, an intentionally invalid JSON request from `http://localhost:5173` returned 403 and the same request from `http://127.0.0.1:5173` reached normal validation and returned 422. After the fix, both returned 422 and an unrelated external origin returned 403. Both loopback spellings are permitted only for the configured frontend port.
- **Mandatory external reasoning process.** Starting the old setup with a `PATH` that excluded `swipl` reproduced `Install SWI-Prolog with brew install swi-prolog`. The old server shell delegated reasoning and capability checks to that executable. The replacement runs the same fixed queries over validated in-memory facts, with request-local directed reachability, resource and result limits, and the same result payloads. The `.pl` rules and source views remain available as educational references. Arbitrary user-supplied Prolog programs were outside the original allowlist and remain outside the engine's interface.
- **Windows dependency resolution.** A wheel probe for the old `uvloop==0.24.0` pin on Windows x64 CPython 3.12 failed with `No matching distribution found`. The portable runtime uses standard asyncio. All revised Python pins, including the Windows-only Colorama dependency, resolved as Windows x64 CPython 3.12 wheels. This confirms wheel availability. Windows installation, execution and PowerShell 5.1 runtime verification are pending until a Windows host is available.
- **Windows launcher and test paths.** The old launcher required Bash, `lsof`, POSIX process checks and `.venv/bin/python`. The shared supervisor starts services with platform-specific process creation and Windows process-tree cancellation for optional map maintenance. The browser test harness selects the native virtual-environment executable. The Windows command wrapper needs neither WSL nor shell policy changes.
- **Prior submission ZIP.** Its recorded SHA-256 matched the locally inspected archive. All eleven geography files and manifests were present. The archive had the old Bash-only launcher and the same external reasoner and dependency pin. Missing datasets were neither observed nor inferred.

The original SWI-Prolog installation served as a comparison oracle on macOS only. Outputs from all nine queries on two baseline scenarios matched the Python outputs as multisets of bindings. The current launcher and runtime have no SWI-Prolog installation requirement.

## Verification scope

The original working tree's report edits and old submission directory were preserved. The checkpoint is `rescueroute-pre-cross-platform`. Test and packaging results are recorded separately from the working project data. The current portable ZIP uses the exact packaged source for both platforms. macOS runtime results and pending Windows runtime status are distinguished in the final verification record.

### Previous archive verification

The final ZIP was extracted into an empty Apple Silicon Mac directory with spaces in its path. Setup installed the dependencies with SWI-Prolog absent from the command path. Start, status, stop and restart worked. The HTTP frontend and API, the geographical and legacy WebSockets, all bundled map packs, and the native reasoning engine were exercised. The extracted suite passed **126 Python tests, 2 frontend unit tests and 41 Chrome tests**. The Chrome run included the seven offline emergency scenarios. Ruff, ESLint, Prettier, TypeScript and the production build passed. Earlier coursework reports describe the former external runtime.

Windows runtime verification remains pending. The Windows x64 CPython 3.12 wheel check resolved 52 pins. The [Vite compatibility note](https://vite.dev/guide/#getting-started) documents Node version support.

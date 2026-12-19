# RescueRoute AI V8

**Intelligent Emergency Response and Geospatial Decision Support**

RescueRoute AI is a CSC 462 teaching application for COMSATS University Islamabad. It combines an offline map of Pakistan, nine real OpenStreetMap routing packs for ten cities, and interactive views of manually implemented Python algorithms and a Python-native knowledge base for the Prolog lessons. The original COMSATS / Park Road lesson remains the default demonstration. Incidents, responders, closures, traffic, hospital capacity, and vehicle positions are simulated.

**Developer** Muhammad Haseeb Akhtar · **Registration** SP25-BSE-024
**Academic reference** CSC 462 Artificial Intelligence Lab Manual SP22 V3.1

## Run locally

Install Python 3.14 (Python 3.12 is also supported) and Node.js 22.12 or newer with npm. Use a supported Node LTS. The Python knowledge base implements the fixed Prolog lesson predicates and needs no external runtime.

### macOS on Apple Silicon

```bash
./scripts/rescueroute setup
./scripts/rescueroute verify
./scripts/rescueroute start
./scripts/rescueroute status
./scripts/rescueroute stop
./scripts/rescueroute test
```

### Windows 11 with PowerShell 5.1

Run from the project directory. These commands work without activating the virtual environment or changing PowerShell execution policy.

```powershell
.\scripts\rescueroute.cmd setup
.\scripts\rescueroute.cmd verify
.\scripts\rescueroute.cmd start
.\scripts\rescueroute.cmd status
.\scripts\rescueroute.cmd stop
.\scripts\rescueroute.cmd test
```

The equivalent PowerShell entry points are `setup-windows.ps1`, `verify-windows.ps1`, `start-windows.ps1`, `status-windows.ps1`, `stop-windows.ps1`, and `test-windows.ps1` in `scripts`.

[Cross-platform setup, recovery and verification](docs/CROSS_PLATFORM_RECOVERY.md)

Open [RescueRoute AI](http://127.0.0.1:5173), [backend health](http://127.0.0.1:8000/api/health), or [the API documentation](http://127.0.0.1:8000/docs). After setup, the bundled maps and academic workflows use local files and loopback. Use `./scripts/rescueroute status` to check the services or `./scripts/rescueroute stop` to stop them.

The default workspace is **Autonomous Emergency Response**. Report a simulated incident or launch the Islamabad demonstration. Python applies educational incident rules, allocates a compatible simulated unit, compares five searches, selects a route and starts movement. Transport destinations use actual mapped hospitals and simulated capability and capacity. Introduce a simulated closure from the mission panel to observe automatic replanning.

The active comparison shows all five search statuses and their actual distance, ETA, objective cost, edge count, expansions and compute time. The map draws every distinct candidate automatically and groups identical road sequences. A thick, outlined green line shows the route the simulator is following. The comparison updates after a disruption and at hospital pickup. [V8 demonstration](artifacts/v8/README.md)

Use **Operations** for supervised dispatch or choose a laboratory workspace to run individual algorithms and inspect their recorded Python and Prolog execution. Autonomous and manual dispatch share a simulator resource boundary within a routing region.

Use the city selector to browse Pakistan or activate an installed routing pack. Islamabad and Rawalpindi share one connected graph. Lahore, Karachi, Peshawar, Faisalabad, Multan, Quetta, Hyderabad, and Swabi each use separate bounded packs. The app shows routing boundaries. Routes connecting other cities require separate connected data. The [archived grid teaching lab](http://127.0.0.1:5173/legacy.html) remains available.

The Search Lab and Compare workspaces replay recorded Python events on real roads. Operations runs simulated dispatch and rerouting. Optimization, Allocation, and Reasoning show their own inputs, decisions, final results, and source. Reports can reopen recorded runs and export their data. Choose **Presentation** for larger result labels and **Guided demo** for the walkthrough.

## Final presentation

After setup, run `./scripts/rescueroute start` and open [RescueRoute](http://127.0.0.1:5173). The ten-minute presentation covers automatic dispatch, a simulated road closure and three optimized on-site visits. The [final acceptance report](docs/FINAL_ACCEPTANCE_REPORT.md) records the 12 module outcomes. The [recordings and actual outputs](artifacts/acceptance/README.md) include raw run evidence and screenshots.

## Verification and documentation

```bash
./scripts/rescueroute test
.venv/bin/ruff check backend scripts
.venv/bin/ruff format --check backend scripts
.venv/bin/python -m scripts.benchmark_regions
```

- [Functional verification matrix](docs/FUNCTIONAL_AUDIT.md)
- [Completion audit and evidence](docs/COMPLETION_AUDIT.md)
- [Geographical coverage, data management, and license](docs/GEOGRAPHICAL_DATA.md)
- [Five- and fifteen-minute demonstration](docs/DEMONSTRATION_GUIDE.md)
- [Architecture](docs/ARCHITECTURE.md)
- [AI lab traceability](docs/AI_LAB_TRACEABILITY.md)
- [Algorithm guide](docs/ALGORITHM_GUIDE.md)
- [Viva preparation](docs/VIVA_PREPARATION.md)
- [V8 specification](docs/V8_SPECIFICATION.md)
- [V7 specification](docs/V7_SPECIFICATION.md)
- [V5 scope](docs/V5_SPECIFICATION.md) and [execution requirements](docs/V5_EXECUTION_REQUIREMENTS.md)

## Multi-resource emergency response

Report an emergency from **Autonomous** and add what the caller can observe. The workspace derives medical, firefighting, rescue, and water-rescue requirements using an educational rule table. It assigns compatible simulated vehicles and shows each vehicle's five search results, selected route, and current task. Only ambulances perform modeled hospital transport. A partial response lists missing capabilities and can coexist with a valid dispatched vehicle.

The roster and its availability are simulated. A base assignment uses a mapped fire station when an eligible access point is available. Otherwise the displayed base is a simulation position. The existing [laboratory workspaces](docs/AI_LAB_TRACEABILITY.md) remain available.

[Multi-emergency scenarios](docs/DEMONSTRATION_GUIDE.md) · [Latest verification evidence](artifacts/multi-response/README.md)

## Geographical search exploration

In **Autonomous**, report an emergency to see the five Python searches for each eligible responder. The bounded replay starts automatically and has its own playback controls. Use **Map mode** for combined exploration, an individual algorithm, or two synchronized maps. **Recorded calculation** opens earlier response, transport and replacement searches when the report contains them.

The outlined green route marks the AI's validated selection. The comparison table and charts separate geographical distance, estimated travel time, objective cost, search effort and computation time. Use the vehicle buttons to inspect a different responder while the simulation continues.

[Offline Chrome recordings and exported measurements](artifacts/live-exploration/README.md) · [Instructor walkthrough](docs/DEMONSTRATION_GUIDE.md#live-geographical-exploration)

## University submission

The final report is prepared for Artificial Intelligence (CSC262), Fall 2026, at COMSATS University Islamabad. It accompanies the final GUI and verified offline evidence.

[Final project report](deliverables/SP25-BSE-024_SP25-BSE-025_RescueRoute_AI_Final_Project_Report.pdf) · [Editable report source and build instructions](deliverables/report-source/README.md) · [Screenshot and test evidence](artifacts/final-report/evidence-manifest.md)

The earlier coursework evidence and PDF describe the original SWI-Prolog-backed release. The current app uses the [shared Python knowledge base](docs/CROSS_PLATFORM_RECOVERY.md).

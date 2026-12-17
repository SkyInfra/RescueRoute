# RescueRoute V2

**AI-Powered Disaster Response and Intelligent Rescue Planning Simulator**

RescueRoute is an offline AI laboratory and emergency operations simulator for CSC 462 at COMSATS University Islamabad. It models a city under disruption so students can compare routing objectives, allocate scarce rescue resources, and inspect how explicit rules produce decisions. The scenarios and triage rules are educational simulations.

**Developer:** Muhammad Haseeb Akhtar · **Registration:** SP25-BSE-024

**Academic reference:** CSC 462 Artificial Intelligence Lab Manual SP22 V3.1

![RescueRoute V2 Mission Launcher running in Chrome](artifacts/v2/after/1440/command.jpg)

## Launch

Install Python 3.12, Node.js with npm, and SWI-Prolog. On macOS with Homebrew the missing tools can be installed with `brew install python@3.12 node swi-prolog`. Setup installs packages into the project virtual environment and the frontend directory using the pinned manifests.

```bash
./scripts/rescueroute setup
./scripts/rescueroute verify
./scripts/rescueroute start
```

- Frontend at [127.0.0.1:5173](http://127.0.0.1:5173)
- Backend health at [127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)
- Swagger at [127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)

`./scripts/rescueroute status` checks the managed processes. `./scripts/rescueroute stop` stops them. Normal execution uses local assets, packages, and SQLite.

## Explore the simulator

- **Command Center and Live Simulation** show actual mission state. Load **Dynamic Road Blockage**, start the mission, and watch the route change at tick 2.
- **Search Laboratory and Comparison Arena** expose BFS, DFS, IDS, UCS, and A*. Use **Weighted Terrain** to compare minimum moves with minimum cost. Replay the trace and inspect the Python lines that emitted it.
- **Rescue Optimization** runs Hill Climbing and a permutation Genetic Algorithm against the same directed route-cost matrix. Compare both on **Genetic Algorithm Optimization**.
- **Resource Allocation** shows CSP constraints, domains, assignments, and backtracking. Try **CSP Equipment Constraint** and **Unsatisfiable CSP**.
- **Knowledge Base and Expert System** run fixed queries in real SWI-Prolog and expose Python forward and backward chaining. Start with **Prolog and Expert Reasoning**.
- **Mission Analytics and Scenario Editor** present stored measurements, export CSV or JSON, and create, validate, import, export, and save city drafts.

The catalog contains 19 scenarios, including Central City Disaster Response, Urban Fire, Earthquake Response, and the original CSP backtracking exercise. The [demonstration guide](docs/DEMONSTRATION_GUIDE.md) covers the full viva workflow.

## Implementation and verification

FastAPI, Pydantic, and Uvicorn serve validated REST endpoints and WebSocket updates. Python owns the simulation and AI. SWI-Prolog derives bindings from scenario facts. React, TypeScript, Vite, Tailwind, PixiJS, React Flow, Recharts, Motion, and Lucide render the interface. SQLite stores user scenarios and completed reports.

```bash
./scripts/rescueroute test
.venv/bin/python -m scripts.benchmark
```

Playwright uses a local Chrome installation by default and opens isolated test services on ports 5174 and 8001. Set `RESCUEROUTE_BROWSER` to another installed Playwright channel if needed. Verification screenshots include the [Search Laboratory](artifacts/demo/03-search-laboratory.png) and [Live Simulation](artifacts/demo/02-live-simulation.png). The benchmark outputs measured medians in [benchmarks.json](artifacts/benchmarks.json).

Localhost binding and host and origin validation restrict access. The API caps request size, grid size, algorithm parameters, and traces. The source inspector and Prolog subprocess only use approved files and query templates. The simulation shares one state per backend process. Collision handling uses waiting and a failure limit. See the [completion audit](docs/COMPLETION_AUDIT.md) for coverage and remaining gaps.

## V2 demonstration

Choose a preset on the mission launcher. On Live Simulation, select **Run AI** to calculate the initial routes before movement. Use **Show final route** to complete the replay, then **Start mission** to release the units. Open [guided mode](http://127.0.0.1:5173/#command?tour=0) for the presentation sequence and the [V2 completion audit](docs/V2_COMPLETION_AUDIT.md) for the before-and-after images and movement evidence.

## Academic documentation

- [Master specification](docs/PROJECT_SPECIFICATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [AI lab traceability](docs/AI_LAB_TRACEABILITY.md)
- [Algorithm guide](docs/ALGORITHM_GUIDE.md)
- [Viva preparation](docs/VIVA_PREPARATION.md)
- [Demonstration guide](docs/DEMONSTRATION_GUIDE.md)
- [Completion audit](docs/COMPLETION_AUDIT.md)

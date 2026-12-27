![RescueRoute AI — Emergency response simulation and geospatial route optimization](docs/assets/branding/banner.png)

# RescueRoute AI

**Which vehicles should respond to a crash, and what happens if their route closes?** RescueRoute AI dispatches simulated responders on real OpenStreetMap roads in Pakistan. Watch Python compare five search algorithms, then close a road and see which crews need a new route.

<p align="center">
  <img src="docs/assets/branding/stack.svg" alt="Python · FastAPI · React · TypeScript · MapLibre · OpenStreetMap" width="680">
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> · <a href="docs/SCREENSHOTS.md">Gallery</a> · <a href="#architecture">Architecture</a> · <a href="docs/ALGORITHMS.md">Algorithms</a> · <a href="docs/BENCHMARKS.md">Benchmarks</a> · <a href="docs/README.md">All docs</a>
</p>

[![Recorded Islamabad simulation with ambulance and fire brigade dispatch, a road closure and hospital transport](docs/assets/demo/rescueroute-demo.gif)](docs/assets/demo/rescueroute-demo.webm)

**Islamabad · 20-second replay** — A road accident with injuries and fire sends two crews. The closure forces the ambulance to reroute while the fire engine continues. Both finish. [Full-resolution WebM](docs/assets/demo/rescueroute-demo.webm) · [Explore the nine workspaces](docs/SCREENSHOTS.md)

## The dispatch problem

The closest vehicle may lack the right equipment. The shortest road sequence may take longer to drive. A hospital may be reachable from the scene but have no simulated beds left. RescueRoute connects these decisions so you can inspect why a plan succeeds, changes or fails.

| Decision | What you can investigate |
| --- | --- |
| What does the incident require? | Report injuries, fire or entrapment. Inspect inferred capabilities, supporting facts and backward proofs in the Python knowledge base. |
| Who can respond? | Compare available units against equipment, vehicle class, capacity, reservations, road access and time budgets. Inspect rejected assignments in Allocation. |
| Which route should each crew take? | Replay BFS, DFS, IDS, UCS and A* on directed roads. Compare distance, estimated travel time, frontier size and search effort. |
| What if conditions change? | Follow each vehicle along road geometry. Close a corridor, compare replacement routes or inspect a hold when no safe continuation exists. |
| In which order should one unit visit several sites? | Compare Hill Climbing and a Genetic Algorithm for compatible on-site visits. Review cost, swaps, crossover and mutation. |
| What happened? | Revisit response and transport calculations, export mission JSON or download execution measurements as CSV. |

## Architecture

```mermaid
flowchart TD
    UI["React + TypeScript"] --- Map["MapLibre map and trace replay"]
    UI <-->|"HTTP and WebSockets"| API["FastAPI"]
    API --> Sim["Python dispatch and simulation"]
    API --> DB[("SQLite history")]
    Sim --> Rules["Rules and CSP allocation"]
    Sim --> Routes["Search and visit optimization"]
    Routes --> Graph["Directed road graph"]
    Packs["Local OpenStreetMap extracts"] --> Graph
    classDef core fill:#102238,color:#fff,stroke:#6088aa
    classDef accent fill:#ff7918,color:#101723,stroke:#bb5010
    class UI,Map,API,DB,Rules,Routes,Graph,Packs core
    class Sim accent
```

Python owns decisions and movement. React renders recorded search events independently of the simulation clock. [Follow a report through the backend](docs/ARCHITECTURE.md) or [inspect the algorithm implementations](docs/ALGORITHMS.md).

## One route, five searches

Park Road, Islamabad · `rescue_02` to `accident_01` · estimated time objective · ten timed runs per algorithm.

| Search | Edges | Distance | Estimated travel | Expansions | Median compute |
| --- | ---: | ---: | ---: | ---: | ---: |
| [BFS](backend/app/algorithms/bfs.py) | 15 | 2,075.85 m | 194.40 s | 201 | 0.389 ms |
| [DFS](backend/app/algorithms/dfs.py) | 59 | 8,364.24 m | 951.28 s | 396 | 1.084 ms |
| [IDS](backend/app/algorithms/ids.py) | 15 | 2,075.85 m | 194.40 s | 1,210 | 5.109 ms |
| [UCS](backend/app/algorithms/ucs.py) | 15 | 2,075.85 m | 194.40 s | 125 | 0.294 ms |
| [A*](backend/app/algorithms/astar.py) | 15 | 2,075.85 m | 194.40 s | 60 | 0.219 ms |

A* expanded **52% fewer nodes than UCS** at the same cost on this pair. BFS matched that cost here, though it minimizes edge count. In a separate three-stop experiment, the genetic search reduced estimated time from **450.74 to 378.36 seconds**. [Method, charts and raw samples](docs/BENCHMARKS.md)

| Compare recorded searches | Inspect optimized visit order |
| --- | --- |
| [![Three synchronized search maps](docs/assets/screenshots/algorithm-comparison.png)](docs/assets/screenshots/algorithm-comparison.png) | [![Genetic algorithm result](docs/assets/screenshots/route-optimization.png)](docs/assets/screenshots/route-optimization.png) |

## Quick start

Install Git, **CPython 3.14 or 3.12** and **Node.js 22.12+ with npm**. On Windows include the Python launcher (`py.exe`). Allow around 2 GB free for checkout, installation and build output. The clean Mac checkout with dependencies occupied about 970 MB. Setup needs internet access. [Python requirements](requirements.txt) and the [frontend lockfile](frontend/package-lock.json) pin dependencies. All 11 geographical files ship in Git, and the default demo runs offline without keys or an external Prolog installation.

### macOS on Apple Silicon

```bash
git clone https://github.com/SkyInfra/RescueRoute.git
cd RescueRoute
./scripts/rescueroute setup
./scripts/rescueroute verify
./scripts/rescueroute start
./scripts/rescueroute status
```

### Windows 11 with PowerShell 5.1

```powershell
git clone https://github.com/SkyInfra/RescueRoute.git
cd RescueRoute
.\scripts\rescueroute.cmd setup
.\scripts\rescueroute.cmd verify
.\scripts\rescueroute.cmd start
.\scripts\rescueroute.cmd status
```

Open [RescueRoute](http://127.0.0.1:5173). The [health endpoint](http://127.0.0.1:8000/api/health) should report `online`. Explore the [local API docs](http://127.0.0.1:8000/docs).

**Try the recorded case.** In Autonomous, search for `33.6509, 73.1604` in the default Islamabad workspace. Choose **Use as emergency location**, select a road accident, mark injuries and active fire, then report it. Pause during travel and introduce a disruption on a remaining road. Compare the two vehicle tabs. The exact outcome depends on the road and timing.

| From the project root | macOS | Windows |
| --- | --- | --- |
| Stop both services | `./scripts/rescueroute stop` | `.\scripts\rescueroute.cmd stop` |
| Run the full suite with Google Chrome installed | `./scripts/rescueroute test` | `.\scripts\rescueroute.cmd test` |

If startup fails, check the language versions, run `verify` and check ports 5173 and 8000. [Recovery and platform notes](docs/CROSS_PLATFORM_RECOVERY.md) · [Targeted test commands](CONTRIBUTING.md). The current clean install was checked on Apple Silicon. Native Windows verification is pending.

## Code map

| Location | Responsibility |
| --- | --- |
| [frontend/src/geo](frontend/src/geo) | React, TypeScript and MapLibre workspaces served by Vite |
| [backend/app/geography](backend/app/geography) | FastAPI routes, WebSockets, road projection, mission state and SQLite history |
| [backend/app/agents](backend/app/agents) | Incident analysis, responder coordination and route selection |
| [Algorithms](backend/app/algorithms) · [knowledge base](backend/app/knowledge_base) · [expert system](backend/app/expert_system) | Python search, optimization, constraints, query bindings and reasoning |
| [data/geography](data/geography) · [scripts](scripts) | Bounded map packs, data preparation and portable launchers |
| [Backend tests](backend/tests) · [browser tests](frontend/tests) | pytest and Playwright, with Vitest for UI logic, Ruff, ESLint and Prettier for code quality |

## Scope and limitations

- This is an academic simulator. Incidents, vehicles, GPS positions, closures, traffic and hospital availability are simulated. It has no connection to emergency services.
- Ten cities use nine bounded regional routing packs, plus a separate Park Road lesson. Islamabad and Rawalpindi share a graph. National map coverage does not imply nationwide routing.
- Travel times use posted or estimated speeds. Turn-restriction relations are outside the model. Playback histories and search budgets are bounded. Heuristic visit optimization can miss the global optimum.

Possible next experiments include modeling turn restrictions and benchmarking more origin–destination pairs across cities.

## Authors

**[Muhammad Haseeb Akhtar](https://github.com/SkyInfra)** · **Maaz Ullah Khan**

Department of Computer Science, COMSATS University Islamabad

## Map credits

Roads, facilities and route artwork © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL. Country context from [Natural Earth](https://www.naturalearthdata.com/). See [dataset sources and boundaries](docs/GEOGRAPHICAL_DATA.md). The data licenses apply to their respective datasets. No software license has been added.

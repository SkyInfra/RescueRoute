# RescueRoute AI V4 completion audit

The geographical audit ran on 17 December 2026 in Google Chrome on macOS. V4 is the default route and the previous grid exercises are archived at `/legacy.html`. The checkpoint is `rescueroute-v2-checkpoint` at `9ee5ebc`. Prior verification remains in the [V2 completion audit](V2_COMPLETION_AUDIT.md).

## Chrome evidence

| Workspace | Observed workflow | Screenshot |
|---|---|---|
| Emergency Operations | Local roads and facilities, guided presentation, route preparation, simulated movement over a WebSocket, held vehicle with an alternative route, and hospital arrival | [Default map](../artifacts/v4/01-operations.png) · [Held for replanning](../artifacts/v4/09-active-replan.png) · [Hospital arrival](../artifacts/v4/10-hospital-arrival.png) |
| AI Search Laboratory | All five searches over cached roads, distinct replay sequences, recorded frontier and g/h/f, highlighted Python line, and selected route | [Source and replay](../artifacts/v4/02-search-code.png) · [Route and trace](../artifacts/v4/02-search-route.png) |
| Algorithm Comparison | A*, UCS, and BFS share endpoints and network conditions, with synchronized replay and measured expanded nodes, edges, distance, ETA, cost, computation, and frontier size | [Comparison](../artifacts/v4/03-comparison.png) |
| Rescue Optimization | Hill Climbing and fixed-seed GA measure the directed route costs. Actual GA crossover, mutation, and survivor events were returned. | [Optimization](../artifacts/v4/04-optimization.png) |
| Resource Allocation | Domain filtering rejects the closer unit for missing extrication equipment. The actual CSP result assigns `rescue_02`. | [Allocation](../artifacts/v4/05-allocation.png) |
| Knowledge and Expert Reasoning | Genuine Prolog eligibility, recommendations and recursive reachability, plus Python chaining and proof | [Reasoning](../artifacts/v4/06-reasoning.png) |
| Scenario Builder | Pick a map location, snap to a retained road vertex, persist to SQLite, then restore the flagship scenario | [Builder](../artifacts/v4/07-scenario.png) |
| Mission Reports | The completed mission appears after simulated hospital arrival, alongside algorithm experiments. JSON export downloads. | [Reports](../artifacts/v4/08-reports.png) |

Viewport evidence includes [1280 × 800](../artifacts/v4/layout-1280.png) and [390 × 844](../artifacts/v4/layout-390.png). A separate Chrome run against the production build clicked a blue route segment directly, closed it, and held the simulated vehicle after producing an alternative. [Production map closure](../artifacts/v4/production-map-closure.png) · [Chrome recording](../artifacts/v4/flagship-demo.webm)

Representative interactions are covered by [the browser tests](../frontend/tests/geospatial.spec.ts). The tests do not exercise every permutation of scenario inputs.

## Deterministic results

The initial route goes from `5136463866` to `6644698087` on the time objective. Computation time varies by run. The reported measurements use 15 runs per algorithm.

| Algorithm | Expanded nodes | Selected directed edges | Distance | Estimated travel |
|---|---:|---:|---:|---:|
| BFS | 201 | 15 | 2,075.85 m | 194.40 s |
| DFS | 396 | 59 | 8,364.24 m | 951.28 s |
| IDS | 1,778 | 15 | 2,075.85 m | 194.40 s |
| UCS | 125 | 15 | 2,075.85 m | 194.40 s |
| A* | 60 | 15 | 2,075.85 m | 194.40 s |

A* and UCS agreed on the optimum for distance, estimated time, and hazard-adjusted time. The dynamic closure fixture holds the vehicle while preserving its position on an open segment. Closing `1674164806:5136463888:0` adds approximately 117.41 m and 31.00 s to the remaining route. The test then resumes and reaches the selected hospital's road access. Separate cases close the vehicle’s current exit or a downstream segment. Both report an unreachable route and the latter preserves the vehicle’s position on the open segment. Hill Climbing and seeded GA both reduce the demo visit order from approximately 450.74 s to 378.36 s. Actual route IDs, recorded counters, and timed results are in the [measurements artifact](../artifacts/v4/measurements.json).

## Tests and service lifecycle

Pytest passed 84 tests, Vitest passed one test, and Chrome passed all 27 browser tests, including 25 archived-lab regressions. Ruff lint and formatting, ESLint, Prettier, TypeScript, and the Vite production build passed. The build emits existing package directive and bundle-size notices. The Python test runner emits the existing Starlette TestClient dependency deprecation warning. [Run summary](../artifacts/v4/verification.txt)

The local launcher stopped both services and restarted them successfully. Vite and FastAPI remain bound to loopback on ports 5173 and 8000.

## Offline operation and security

Chrome used a non-listening external proxy plus request interception that rejects non-loopback requests. The flagship suite recorded no external page requests and exercised the packaged geographical map, search, optimization, CSP, SWI-Prolog, Python inference, and simulated dispatch. This test constrained Chrome's traffic. The Mac network interface remained enabled.

FastAPI uses the inherited localhost, trusted-host, origin, and request size protections. Geographical coordinates and references are bounded and validated against the extract. The dataset is loaded from a fixed path, code retrieval uses an allowlist, and SWI-Prolog receives internally constructed facts and fixed query templates. Worker concurrency, deadlines, cancellation, and trace limits remain enforced. The npm and installed Python dependency advisory scans reported zero known vulnerabilities.

## Limits

The shipped extract covers part of Islamabad. Rawalpindi, traffic telemetry, turn-restriction relations, operational road safety, and live hospital systems are outside the model. The local offline vector renderer needs WebGL in Chrome. One simulation runs per process. Simulation history persists when a mission completes. Saved inputs and reports persist locally, while the active mission resets on process restart. Exact geographical scope and source provenance appear in [geographical data](GEOGRAPHICAL_DATA.md).

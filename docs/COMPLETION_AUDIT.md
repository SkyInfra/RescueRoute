# Completion audit

RescueRoute runs locally as a Python-first AI semester project. The working implementation covers all 13 functional modules, all 10 screens, all 13 instructional lab topics, and all 15 supplied demonstration scenarios. Verification covers the core behavior of each module. The limitations below identify acceptance details beyond that core coverage.

## Core verification

| Module | Evidence |
|---|---|
| City environment | Validated dimensions and terrain, legal movement tests, and PixiJS canvas verified in Chrome |
| Disaster and incident simulation | Deterministic blockage and full-mission tests include fire, flood, collapse and earthquake changes |
| Rescue agents | Tick-by-tick occupancy and movement assertions, delivery and pickup events |
| Classical search | BFS, DFS, and IDS tests cover paths, cutoff, backtracking and unreachable goals |
| Cost-based search | UCS and A* agree with an independent weighted relaxation reference on 20 seeded maps |
| Dynamic replanning | Full mission logs three replans and both automated suites exercise the scheduled road blockage |
| Sequence optimization | Seeded runs, correct route costs, exhaustive small-instance checks, permutation operators and elite survival |
| Resource allocation | Equipment rejection, MRV, forward checking, backtracking, capacity and unsatisfiable examples |
| Prolog knowledge base | Real SWI-Prolog bindings, recursive hospital reachability and controlled query validation |
| Explainable expert system | Real Prolog recommendations plus forward and backward proof tests, including cycle protection |
| Comparison and benchmarking | Independent local benchmark with fixed inputs and actual timing; interactive comparison and export |
| Scenario and map editor | JSON schema and persistence tested through REST; Chrome edits, undoes, saves and reloads |
| Code inspection and analytics | Chrome verifies real source, trace-linked lines and downloadable CSV; reports use real execution results |

All 15 named scenarios have a dedicated outcome test in `backend/tests/test_demonstrations.py`. The 13 instructional labs are mapped in [AI lab traceability](AI_LAB_TRACEABILITY.md). The five agent roles are rescue vehicle, incident monitor, dispatch, optimization, and knowledge/reasoning.

## Final test results

- Pytest passed 62 backend cases. Ruff checks passed.
- Vitest passed one frontend unit test. ESLint, Prettier, TypeScript, and the Vite production build passed.
- Playwright passed nine Chrome tests against real local services. The final test followed the full mission through four rescues and a persisted mission report.
- The startup, status, duplicate-start detection, shutdown, and restart commands were exercised on macOS.

## Measured evidence

Search used 31 repetitions on the same Weighted Terrain map with tracing disabled. Optimization used seven repetitions with seed 42 and a 24-member population for 24 generations on Genetic Algorithm Optimization. The exact medians and parameters are saved in [benchmarks.json](../artifacts/benchmarks.json).

| Run | Observed result |
|---|---|
| BFS, DFS, IDS on weighted snapshot | Each found a six-move route costing 41 on this input |
| UCS | Eight moves, cost 8, 69 expanded nodes |
| A* | Eight moves, cost 8, 9 expanded nodes |
| Hill Climbing | Cost 120 → 49, improvement 59.17% |
| Genetic Algorithm | Cost 120 → 49, improvement 59.17% |
| Complete Disaster Mission | Four rescues, 31 simulation ticks, five active incidents, three route replans |

## Security checks

The app defaults to loopback addresses. Host and origin checks protect local mutation and WebSocket routes. Validation tests cover oversized requests, invalid grid data, disallowed Prolog templates, unknown source files and rejected WebSocket origins. Workers enforce two concurrent AI jobs and cooperative deadlines. Prolog runs with fixed goals, schema-generated fact payloads and a subprocess timeout. Search and optimization requests can carry a job UUID, and the search UI exposes cancellation while a job is active.

The dependency audit uses npm advisory data and pip-audit. At the final check both reported zero known advisories in the resolved dependencies. The project has no remote configured.

## Limits and outstanding verification

- Missions use one shared state per backend process. Occupancy uses waiting and route detours. Persistent contention can end a task as unreachable.
- Allocation models aggregate hospital beds and estimates each victim’s leg from the current vehicle position. Subsequent movement consumes real fuel and may require replanning. A full multi-stop vehicle scheduling solver remains future work.
- Trace recording and WebSocket sampling are bounded. Long runs retain enough data for metrics, while early playback can omit later candidate and population details. Live Simulation exposes the latest route replay on demand.
- Vehicle and victim rosters can be updated through validated scenario drafts or the dedicated API before dispatch. Edits during a running mission require a reset.
- Prolog graph and Python proof visualizations cover the documented templates. The Python chaining demonstration uses a smaller rule set than Prolog.
- The project has automated coverage for all ten routes and representative controls. Exhaustive checking of every control, all browser engines, and formal accessibility conformance remain unverified.
- Build output reports package-level client-directive warnings and a large bundle warning. Type checking and production output succeed.

Screenshots were captured from the running application in Chrome. See [Command Center](../artifacts/command-center.png), [Search Laboratory](../artifacts/search-laboratory.png), and [Live Simulation](../artifacts/live-simulation.png).

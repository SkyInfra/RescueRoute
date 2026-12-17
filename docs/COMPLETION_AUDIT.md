# University demonstration readiness audit

The latest redesign, evidence and limitations are in the [V2 completion audit](V2_COMPLETION_AUDIT.md). This page preserves the V1 readiness audit.

Audit performed on 17 December 2026 using Chrome on macOS. The application retains its existing ten-screen layout and Python-first architecture. The original 15 scenarios remain available, and the catalog now includes a compact 16th scenario for repeatable CSP backtracking.

## Screen and control evidence

Each screenshot was captured in Chrome against real local services and inspected. The main visuals were checked at 1440 × 970. All ten routes were also opened at 390 × 844 and checked for document-level horizontal overflow. The browser verification lives in [application.spec.ts](../frontend/tests/application.spec.ts) and [demo-readiness.spec.ts](../frontend/tests/demo-readiness.spec.ts).

| Screen | Exercised controls and observed result | Screenshot |
|---|---|---|
| Command Center | Navigation links, collapse and expansion, live and report shortcuts, lab shortcut, zoom in and out, educational grid, drag, and reset. Canvas changes were observed and its width was checked against the container after sidebar expansion. | [Command Center](../artifacts/demo/01-command-center.png) |
| Live Simulation | Scenario load and restart, routing algorithm, speed, start, pause, resume, step, stop, reset, route and search overlays, incident kind and coordinates, manual incident placement, and latest-route inspection. The first move matched Python's planned path. Blocking the next cell produced a new search ID and a path avoiding that cell. | [Live Simulation](../artifacts/demo/02-live-simulation.png) |
| Search Laboratory | All five algorithms, scenario and endpoint selection, coordinate input and validation, IDS depth, map endpoint placement, playback speed, timeline, next and previous, play and pause, restart, event jump, tree disclosure, and vehicle animation. Expansion sequences differed, map pixels changed during replay, and the real trace lines were visible in the correct Python files. | [Search Laboratory](../artifacts/demo/03-search-laboratory.png) |
| Comparison Arena | Algorithm checkboxes, minimum selection state, run, and synchronized step. UCS and A* agreed on optimum cost 8, and the browser displayed distinct expansion counts. | [Comparison Arena](../artifacts/demo/04-comparison-arena.png) |
| Rescue Optimization | Scenario selection, both methods, comparison, population, generations, mutation and crossover rates, seed, convergence metric, and trace jump. Verified accepted swaps, population rows, `fitness = 1/(1 + cost)`, tournament parents, crossover, mutation, and survivors. | [Rescue Optimization](../artifacts/demo/05-rescue-optimization.png) |
| Resource Allocation | Scenario, available-unit toggles, hospital capacity, solve, and trace jump. Results include variable domains, equipment and capacity rejections, a real empty domain, and two backtracks before the valid assignment. | [Resource Allocation](../artifacts/demo/06-resource-allocation.png) |
| Knowledge Base | All five query templates, structured fact edits, result bindings, Prolog source file selector, scenario facts disclosure, and graph zoom and fit. SWI-Prolog returned actual eligibility bindings and recursive hospital reachability. | [Knowledge Base](../artifacts/demo/07-knowledge-base.png) |
| Expert System | Scenario selection, all three inference modes, editable goal, and inference controls. Verified forwarded facts, a proved backward goal, and actual SWI-Prolog recommendation rules. | [Expert System](../artifacts/demo/08-expert-system.png) |
| Mission Analytics | Refresh, report-type filter, detail disclosure, CSV and JSON downloads. The full-mission Chrome test verified the persisted rescue report. | [Mission Analytics](../artifacts/demo/09-mission-analytics.png) |
| Scenario Editor | Dimensions and new city, draft name and description, terrain and cost, entity and incident brushes, coordinate selection, equipment and severity, transport, undo and redo, erase, reset, invalid and valid JSON imports, JSON export, save and reload. Exported draft contents confirmed entity positions and removal of the erased fire truck. | [Scenario Editor](../artifacts/demo/10-scenario-editor.png) |

## Corrections verified

- Search playback delays route drawing until the final trace event or vehicle animation. The legend identifies expanded cells, frontier, and current cell. IDS clears the map’s expanded-cell overlay at each new depth pass while retaining total search metrics.
- Trace panels name the actual FIFO queue, stack, or priority heap. UCS and A* retain the heap snapshot on a relaxation. The inspector scrolls within the source pane to the emitting line, and event jump selects the first recorded occurrence of the chosen event.
- Canvas resize follows its parent after sidebar and layout changes. Live movement finishes the current segment before turning and snaps to an authoritative cell when snapshots are discontinuous. The SVG fallback also supports pan, zoom, grid, overlays, and coordinate picking.
- Search results are cleared when the query changes, and new settings are locked during execution. The Python tests verify cancellation of an active worker as well as an unknown job. Genetic fitness and cost are positioned before the chromosome columns, and survivor events are labeled separately.

## Run, security and academic evidence

- **Tests and build.** Pytest passed 64 cases. Vitest passed one case. Ruff lint and formatting, ESLint, Prettier, TypeScript, and the Vite production build passed. All 22 Playwright Chrome tests passed, including the complete mission and the SVG fallback.
- **Offline operation.** A fresh Chrome session used a non-listening proxy for external destinations, allowed loopback traffic, and blocked any non-loopback page requests. The map, WebSocket, A* search, SWI-Prolog reachability, and bundled Swagger UI loaded successfully. Zero external page requests were observed. The Mac’s network interface remained enabled.
- **Start and stop.** `stop` closed both local ports, `start` restored both services, and a duplicate start detected the existing instance. The roster, health, and Swagger bundle endpoints responded after restart. A detached launcher keeps both services running after the command exits. A subsequent status and HTTP check confirmed the applications on ports 5173 and 8000.
- **Security.** The fresh npm advisory scan and pip-audit scan each reported zero known advisories for the resolved dependencies. Automated coverage includes invalid and oversized inputs, allowed hosts and origins, WebSocket origin rejection, source allowlisting, controlled Prolog templates, and job cancellation.
- **Academic review.** The 13 instructional topics were checked against the project’s [AI Lab Traceability Matrix](AI_LAB_TRACEABILITY.md). Reviewed the search dispatcher, all five search implementations, Hill Climbing, the Genetic Algorithm, CSP, both Python chaining engines, and their real Prolog integration. Labs 09 and 15 are examinations. See the [hand-worked examples](DEMONSTRATION_EXAMPLES.md) and the [five- and fifteen-minute walkthroughs](DEMONSTRATION_GUIDE.md).

## Measured outcomes

| Reproducible run | Observed outcome |
|---|---|
| Weighted Terrain | BFS finds 6 moves costing 41. UCS and A* each find 8 moves costing 8 and expand 69 and 9 nodes respectively. |
| DFS Exploration | DFS returns 12 moves with backtracking. BFS on the same grid returns 10 moves. |
| IDS Depth Search | Limit 3 reports a depth limit. Limit 4 finds the four-move goal. |
| CSP Backtracking | Two backtracks, then `a → second`, `b → first`, and `c → third`. |
| Complete Disaster Mission | Four rescues in 31 simulated ticks, with three routes recalculated after the scheduled blockage. |
| Default fixed-seed optimization benchmark | Both methods reduce cost from 120 to 49 using the benchmark parameters. The short, forced-operator GA used in the walkthrough has a different budget and reaches 70. |

A fresh benchmark used 31 runs per search algorithm and seven runs per optimization method. The recorded timing results and parameters are in [benchmarks.json](../artifacts/benchmarks.json). Use the cost and expansion counts for a deterministic demonstration. Chrome displays the actual elapsed time of each individual run.

## Boundaries of the audit

The browser checks use representative inputs for each workflow. Firefox, Safari, formal accessibility certification, and every possible input combination remain outside this audit. The simulation shares one mission state per service process. Allocation estimates before dispatch, and long traces retain a bounded prefix. The DFS and IDS stack panels display at most 40 retained entries. The production build still emits package-level client-directive and bundle-size warnings. The backend tests emit a Starlette test-client dependency deprecation warning.

To refresh the screenshots, start the isolated Chrome audit with `RESCUEROUTE_CAPTURE_DEMO=1 npm run e2e -- tests/demo-readiness.spec.ts` from `frontend`.

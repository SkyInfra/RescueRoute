# RescueRoute V8 completion audit

> **Current verification scope, 27 December 2026.** The [portfolio walkthrough](SCREENSHOTS.md) uses application revision `a7b1f8a`. A clean Apple Silicon checkout installed with CPython 3.14.7, Node 26.13.0 and npm 11.20.0, verified 11 data files and ran in Chrome. Runtime reasoning uses the [Python knowledge base](../backend/app/knowledge_base/engine.py). Native Windows execution remains unverified. The [benchmark](BENCHMARKS.md) covers one origin and destination. The evidence below describes historical releases and their dependencies.

V8 starts from V7 commit `4fee8ac`, preserved at `rescueroute-v7-checkpoint`. It reuses the original Python search algorithms, CSP allocation, SWI-Prolog hospital selection, Python road interpolation and the MapLibre map. [V7 audit](V7_COMPLETION_AUDIT.md)

## Implementation and observed behavior

- The operator entered a mapped Park Road emergency location and reported it once in Chrome. The application selected resources, calculated routes and dispatched without a second button.
- The worker publishes the real status of each search. Results carry a comparison ID, shared start and goal, dataset version and road-condition evidence. The table shows the measured distance, travel estimate, objective, edge count, expanded nodes and computation time.
- The map groups identical directed edge sequences. The active selection is green with a high-contrast outline. Alternatives retain their algorithm color and line style. The selected route fits automatically, and the map marker follows the authoritative Python coordinates.
- The active comparison changes after a closure and at hospital pickup. The report preserves the original response and transport comparisons along with replans. A closure on an occupied segment keeps the same position until reopening.
- Chrome checked automatic continuation, pickup, transport, final travel figures and report export with external requests blocked. The original course workspaces stay available. [Screenshots, recording and exported report](../artifacts/v8/README.md)

## Verification scope

Searches run in a bounded sequence in a background worker. The simulator selects after that sequence completes, with a 650 ms budget per search and an overall mission planning deadline. Fast transitions can occur between browser polling intervals. Selection minimizes the configured objective. Equal objective costs use estimated time, distance, edge count and stable algorithm name in that order. A comparison that returns no valid candidate produces a failed intake or holds the vehicle during a live mission.

Replanning from inside an open segment preserves movement along that segment. The replacement candidates share the next intersection as their search origin. The selected-route readout measures the remaining prefix and the chosen replacement together. Travel time is modeled from the installed geographic data and simulated conditions.

The full recorded autonomous mission uses the Park Road pack. The regional geography regressions still exercise the offline nationwide map, the connected metro route and representative city switches. Capacity, traffic changes, dispatch and patient pickup are educational simulation values.

## Recorded Park Road measurements

| Result | Distance | Estimated travel |
| --- | ---: | ---: |
| Original response comparison, A* selected | 2,075.85 m | 194.40 s |
| Transport comparison, A* selected | 2,114.84 m | 183.52 s |
| Remaining response before and after the closure | See exported road sequences | 176.41 s → 207.40 s |

The completed mission travelled 2,193.26 m on the response leg and 2,114.84 m on the transport leg. Total simulated movement was 4,308.10 m in 408.92 simulated seconds. [Chrome export](../artifacts/v8/islamabad-mission.json)

## Automated checks

| Check | Observed result |
| --- | --- |
| Python | 111 passed, including progressive comparison, objective ties, unreachable routes, execution budgets, a closure on the occupied edge, traffic repricing and mission completion. One pre-existing Starlette TestClient deprecation warning. |
| Chrome | 34 passed in the complete run. The archived editor saved with an unexpected name in that run and passed in isolation. All 35 distinct cases passed across the two runs. The recorded V8 flagship also passed separately. |
| Frontend and production | Two Vitest tests passed. Ruff, ESLint and Prettier checks passed. TypeScript and the Vite production build passed with existing dependency directive and bundle-size warnings. |
| Dependency advisories | npm and pip-audit reported zero known advisories. The Python scan covered 64 packages. |
| Local startup | Stopped and restarted the normal localhost services. The API health check reported SWI-Prolog available. |

[Recorded verification excerpts](../artifacts/v8/verification.txt)

## Final project acceptance

The final audit started from V8 `a2c39b0`. It used the same stack and default Autonomous workspace. The optimized-visits display now follows each admitted stop automatically and preserves the operator’s speed setting. The final screen reports when the sequence completes. The archived editor test synchronizes on the named draft and checks the actual save request, addressing the V8 regression that had saved under an unexpected name in one run.

| Measured result | Observed outcome |
| --- | --- |
| Autonomous Islamabad flagship | `medic_04` reached Islamabad Medical Complex. The closure changed the remaining estimate from 181.21 s to 212.20 s. The report measured 4,308.10 m in 408.92 simulated seconds. |
| Compatible three-stop sequence | Initial order `stop_0 → stop_1 → stop_2`. Both optimizers found `stop_1 → stop_0 → stop_2` at 378.364857 s, down from 450.738026 s. All three visits completed automatically. |
| Concurrent resource reservation | The moderate report retained `medic_04` while the critical report received `medic_01`. A mixed-priority on-site sequence returned HTTP 422. |
| Academic runs | Actual search measures, cutoff, optimizer traces, CSP assignment, Prolog eligibility, recursive reachability, expert recommendation, forward facts and backward proof were captured in Chrome. |

The [final matrix](FINAL_ACCEPTANCE_REPORT.md) records 11 verified modules and one partial. Regional on-site optimization reserves the admitted sequence and handles only compatible moderate-priority visits. The application classifies urgent requests, and its admission policies do not implement preemption or a system-wide priority queue.

[Recordings, screenshots, and reported measures](../artifacts/acceptance/README.md)

### Final verification results

| Check | Observed result |
| --- | --- |
| Python regression | 111 passed. The installed Starlette test client reported one existing deprecation warning. |
| Chrome end to end | 36 passed in one full run against a fresh isolated database. The previously intermittent archived editor test passed. Targeted recorded runs independently passed the flagship, batch and laboratory cases. |
| Frontend and production build | Two Vitest tests passed. TypeScript and the Vite production build passed. Vite reported its existing dependency directive and bundle-size warnings. |
| Lint and formatting | Ruff, ESLint and Prettier passed. |
| Security checks | npm reported zero known advisories. `pip-audit` covered 64 installed Python packages and reported zero known advisories. Python exercised request size and input limits, WebSocket origin checks, source and Prolog allowlists, and cancellation. |
| Offline execution and restart | Chrome blocked external browser traffic for the flagship. The application stopped and restarted cleanly on loopback with SWI-Prolog available. |

[Check excerpts](../artifacts/acceptance/verification.txt)

## Multi-emergency recording

The fresh 1280 × 800 offline Chrome run used the same form and Python services as the normal application. The recorded road accident with fire and injuries dispatched `medic_04` and `engine_03`. Both moved along their road geometry. Closing `6644917098:6644917085:0` changed the ambulance's remaining estimate from 177.61 s to 631.99 s. The fire brigade retained its route and completed its simulated firefighting response. The ambulance completed hospital transport.

The separate building fire ran `engine_03` and recorded a symbolic firefighting operation. The collapse dispatched `medic_04` and `rescue_02`, with distinct carrier and rescue outcomes. With the fire brigade reserved by an earlier paused mission, the new combined report dispatched only the ambulance and exported `partial` with `firefighting` listed as missing. Medical and injury-only accident reports also completed hospital transport in the same walkthrough.

The rules combine observed facts through Python forward chaining, produce a backward proof for each capability, and compare the result with the bindings returned by SWI-Prolog. The CSP reserves distinct vehicles. Responder road restrictions are educational rules over stored road classes. When a multi-vehicle incident is missing a capability the other selected tasks can still finish. The application keeps regional reservations and rejects concurrent intake during the short assignment window. There is no automatic priority retry queue or interruption of protected tasks.

[Offline recording, screenshots and exported results](../artifacts/multi-response/README.md)

### Enhancement verification

| Check | Observed result |
| --- | --- |
| Python regression | 123 passed, including real SWI-Prolog inference and regional reservation checks. Starlette reported one existing test-client deprecation warning. |
| Chrome regression | 37 passed in one complete run against an isolated database. |
| Recorded Chrome walkthrough | All seven scenarios passed in one offline test. The export, screenshots and recording come from that run. |
| Frontend checks | Two Vitest tests passed. Ruff lint and formatting, ESLint, Prettier, TypeScript and the Vite production build passed. Vite reported existing dependency directive and bundle-size warnings. |
| Dependency advisories | npm and pip-audit reported zero known advisories. The Python audit covered 64 installed packages. |
| Local restart | The normal loopback services stopped and restarted. The health endpoint confirmed SWI-Prolog was available. |

[Regression and build excerpts](../artifacts/multi-response/verification.txt)

## Live geographical search

The three offline Chrome recordings exercised automatic ambulance dispatch, fire-brigade dispatch and a combined accident with independent route comparisons. Chrome compared the road IDs drawn during playback with the IDs in the recorded Python events and matched the outlined route to the selected edge sequence. It opened the five Python source files at recorded lines, played both side-by-side maps, and confirmed the vehicle moved while the trace stayed paused.

The medical mission traveled 4,190.69 m across response and hospital transport. The fire brigade traveled 1,351.75 m before completing its simulated on-site response. In the combined accident, closing `1671450931:1671450922:0` changed the ambulance's remaining estimate from 96.84 s to 211.66 s. The fire brigade kept its original route. The downloaded reports preserve the old and new comparison IDs and measurements.

| Check | Observed result |
| --- | --- |
| Python | 123 passed. Verified actual frontier and cost events, real directed edges, selection ties and a non-A* selection, reachability and execution limits, cancellation, and mission-scoped trace access. One existing Starlette test-client deprecation warning. |
| Existing Chrome regression | All 37 cases passed in one isolated run, including the seven previously recorded multi-response scenarios and the offline AI labs. |
| New recorded Chrome verification | Three scenarios passed against an isolated local database with external browser requests blocked. Each exported a completed simulated mission with the original measurements and traces. |
| Frontend and build | Two Vitest tests passed. Ruff, ESLint, Prettier, TypeScript and Vite build passed. Vite still reports dependency directive and bundle-size warnings. |
| Dependencies and restart | npm and pip-audit found zero known advisories. The Python scan covered 64 packages. The regular loopback services restarted and reported SWI-Prolog available. |

Map exploration uses bounded playback of recorded events. Live waiting and computing labels depend on polling and may pass between refreshes. The recorded steps and real computation times use separate clocks. Side-by-side inspection shows a pair of algorithms at the same recorded playback position.

[Recordings, screenshots, metrics and verification logs](../artifacts/live-exploration/README.md)

## Final university GUI and report

The submission starts from baseline `d5ed6b0` and preserves its teaching workspaces and emergency behaviours. The final application revision is `d3cc1e9`. The command bar, responder typography and form controls now use the RescueRoute theme. The incident briefing reads the backend’s actual facts, required capabilities, allocations and decision reasons. The map distinguishes ambulance, fire brigade and specialized rescue and indicates heading from simulated motion. Selecting the map symbol or its keyboard-accessible responder tab opens the corresponding information. The Reports workspace displays saved autonomous outcomes and keeps their JSON downloads.

The GUI inspection covered all nine geographical workspaces and all ten archived screens at 1280 × 800, 1440 × 900 and 1920 × 1080. The shorter condition label fixes clipping in the original two-column intake layout. A regional status integration check observed the Park Road command counts change from 0 active and 5 available to 1 active and 4 available after automatic reservation. The endpoint rejected an unsupported region. An isolated offline Chrome run exercised all seven classroom shortcuts against actual services.

The browser evidence includes automatic five-search planning, individual and synchronized inspection, independent vehicle movement, replan histories, simulated hospital arrival, both optimizers, CSP, actual SWI-Prolog, forward and backward inference, partial response and report download. The application preserves operational limits described in the acceptance report.

[Final screenshot manifest](../artifacts/final-report/evidence-manifest.md) · [Viewport inspection](../artifacts/final-report/layout/README.md) · [Verification transcripts](../artifacts/final-report/verification.txt)

The submission’s combined accident closed road edge `1671450931:1671450922:0` while the ambulance was en route. Its remaining time estimate changed from 99.24 s to 214.06 s. The engine’s route did not change. The ambulance and engine both reached their incident-specific simulated outcomes.

| Final submission check | Result |
| --- | --- |
| Complete Chrome regression | 41 passed in one isolated run. The additional focused verification passed all six cases. |
| Python and frontend | 123 Python tests and two Vitest tests passed. Starlette reported one existing deprecation warning. |
| Classroom mode | Seven genuine shortcuts passed in a separate isolated session with external requests blocked. |
| Quality and security | Ruff, ESLint, Prettier, TypeScript and Vite production build passed. npm and pip-audit reported zero known advisories across their respective dependency sets. The 64-package Python scan was recorded. |
| PDF and app | The report includes 44 A4 pages, 36 numbered figures, 14 tables, embedded fonts, both authors in metadata and clickable navigation. The loopback app restarted successfully with SWI-Prolog. |

Earlier Chrome runs caught a cold-map timeout and scenario synchronization issues. The final checks wait for the selected method, keep the response phase stable during source inspection, and stage a future-edge closure while the simulation is paused. The separate combined demonstration exercises automatic replanning while moving. The transcripts retain the earlier failures and the final passing run.

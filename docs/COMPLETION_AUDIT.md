# RescueRoute V8 completion audit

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

# RescueRoute V2 handoff

The redesign makes the city the primary workspace. It keeps the existing Python search, optimization, allocation, and inference engines. The V1 baseline is available locally at `rescueroute-v1-checkpoint` and commit `6f93486`. The [V2 brief](V2_SPECIFICATION.md) is preserved verbatim.

## Visual evidence

These are full Chrome captures from the actual application. The before captures reflect the live state at the start of the audit. The after captures deliberately show active results where the screen supports an experiment.

| Screen | Before 1440 × 900 | After 1440 × 900 | Before 1280 × 800 | After 1280 × 800 |
|---|---|---|---|---|
| Mission Launcher | [V1](../artifacts/v2/before/1440/command.jpg) | [V2](../artifacts/v2/after/1440/command.jpg) | [V1](../artifacts/v2/before/1280/command.jpg) | [V2](../artifacts/v2/after/1280/command.jpg) |
| Live Simulation | [V1](../artifacts/v2/before/1440/live.jpg) | [V2](../artifacts/v2/after/1440/live.jpg) | [V1](../artifacts/v2/before/1280/live.jpg) | [V2](../artifacts/v2/after/1280/live.jpg) |
| Search Laboratory | [V1](../artifacts/v2/before/1440/search.jpg) | [V2](../artifacts/v2/after/1440/search.jpg) | [V1](../artifacts/v2/before/1280/search.jpg) | [V2](../artifacts/v2/after/1280/search.jpg) |
| Comparison Arena | [V1](../artifacts/v2/before/1440/compare.jpg) | [V2](../artifacts/v2/after/1440/compare.jpg) | [V1](../artifacts/v2/before/1280/compare.jpg) | [V2](../artifacts/v2/after/1280/compare.jpg) |
| Rescue Optimization | [V1](../artifacts/v2/before/1440/optimize.jpg) | [V2](../artifacts/v2/after/1440/optimize.jpg) | [V1](../artifacts/v2/before/1280/optimize.jpg) | [V2](../artifacts/v2/after/1280/optimize.jpg) |
| Resource Allocation | [V1](../artifacts/v2/before/1440/allocation.jpg) | [V2](../artifacts/v2/after/1440/allocation.jpg) | [V1](../artifacts/v2/before/1280/allocation.jpg) | [V2](../artifacts/v2/after/1280/allocation.jpg) |
| Knowledge Base | [V1](../artifacts/v2/before/1440/knowledge.jpg) | [V2](../artifacts/v2/after/1440/knowledge.jpg) | [V1](../artifacts/v2/before/1280/knowledge.jpg) | [V2](../artifacts/v2/after/1280/knowledge.jpg) |
| Expert System | [V1](../artifacts/v2/before/1440/expert.jpg) | [V2](../artifacts/v2/after/1440/expert.jpg) | [V1](../artifacts/v2/before/1280/expert.jpg) | [V2](../artifacts/v2/after/1280/expert.jpg) |
| Mission Analytics | [V1](../artifacts/v2/before/1440/analytics.jpg) | [V2](../artifacts/v2/after/1440/analytics.jpg) | [V1](../artifacts/v2/before/1280/analytics.jpg) | [V2](../artifacts/v2/after/1280/analytics.jpg) |
| Scenario Editor | [V1](../artifacts/v2/before/1440/editor.jpg) | [V2](../artifacts/v2/after/1440/editor.jpg) | [V1](../artifacts/v2/before/1280/editor.jpg) | [V2](../artifacts/v2/after/1280/editor.jpg) |

The [Chrome movement recording](../artifacts/v2/evidence/movement.webm) shows the live canvas. Compare [planned tick zero](../artifacts/v2/evidence/tick-0.jpg), [first movement](../artifacts/v2/evidence/tick-1.jpg), [hold and replanning](../artifacts/v2/evidence/tick-2.jpg), and [replacement route movement](../artifacts/v2/evidence/tick-3.jpg) against the [Python snapshot ledger](../artifacts/v2/evidence/mission-frames.json). The [completed mission](../artifacts/v2/evidence/mission-complete.jpg) was also captured in Chrome. The recording made no changes to the simulator's route data.

## Functional evidence

- The **Central City** fixture runs actual SWI-Prolog reasoning and CSP assignment before evaluating each unit’s initial Python route. The new **Run AI** action produces plans at tick zero, with vehicle positions unchanged. **Show final route** can finish the replay before dispatch.
- At tick 2, the advertised road closure intersects the medic’s original plan. The prepared unit waits while Python finds a replacement route. It proceeds on the next tick. The deterministic default completes four rescues in 60 ticks in the prepared workflow. The original full mission remains available and completes in 31 ticks.
- Search replay still exposes the true FIFO queue, DFS and IDS stacks, UCS and A* heaps, depth limits, and A* terms. The map displays the candidate and current cell separately. Comparison counters advance from each algorithm’s own trace. Weighted Terrain gives BFS six moves at cost 41, while UCS and A* return eight moves at cost 8.
- Optimization uses real route legs to draw a candidate Hill Climbing route and tokenizes the recorded GA chromosomes. The constraint board uses recorded assignments and rejections. The knowledge graph connects equipment facts and actual variable bindings. The advisor explains Python proof and rule events or presents SWI-Prolog conclusions.
- The guided sequence has 12 steps, from the rescue problem through the integrated mission. The browser tests verify navigation, a real run, and the source dialog. The guide links each stage to its existing screen.
- Map rendering uses local procedural graphics. A Chrome teardown regression surfaced while switching away from simultaneous Pixi canvases. Each canvas now releases its own renderer without clearing the shared texture pool. Navigation and comparison are included in the regression suite.

## Regression results

| Check | Result |
|---|---|
| Python and live SWI-Prolog regression suite | 72 Pytest cases passed, including tick-zero planning, all three new missions, and the off-road fire regression. |
| Browser testing | 25 Chrome Playwright cases passed, covering the legacy workflows and the new launcher, guided flow, and direct map tools. |
| Frontend unit and build checks | Vitest, ESLint, Prettier, TypeScript, and the Vite production build passed. The build still reports package-level client directives and a large-chunk warning. |
| Style checks | Ruff validation and formatting passed. No new npm or Python dependencies were added. |
| Visual review | All ten pages were opened and captured at 1440 × 900 and 1280 × 800 before and after the redesign. After-capture checks found no document-level horizontal overflow. Narrow browser regression runs at 390 pixels also passed. |
| Lifecycle | Verified shutdown, a ready-state restart, duplicate-start detection, and both localhost endpoints. |

## Security, limits, and launch

The backend is still bound to loopback. Pydantic validation, origin checks, source allowlisting, guarded Prolog templates, execution deadlines, and worker limits remain in place. The new Prolog templates use fixed predicates. The existing Chrome offline check blocks external browser requests and verifies local search, Prolog and Swagger. The npm and Python dependency scans reported zero known advisories.

Per-tile terrain-cost editing selects the type from the clicked cell and updates that terrain type for the scenario. It does not change only one cell. Direct editing of unit starts, victims, and costs is available before planning. During movement the map accepts incident changes. City building ornaments and road markings are schematic and share the authoritative four-directional grid. The scenario supplies simulated victim requirements, and Prolog and CSP evaluate those requirements. The overview minimap appears on larger maps or while zooming and following. Route replay is bounded, and active missions share the local server instance. Verification covered Chrome at the audited desktop sizes and narrow-width regression checks. Other browsers and formal accessibility conformance remain unverified.

```bash
./scripts/rescueroute setup   # first install only
./scripts/rescueroute start
./scripts/rescueroute status
./scripts/rescueroute test
```

Open [RescueRoute](http://127.0.0.1:5173) or [local API docs](http://127.0.0.1:8000/docs). After installation, normal use is local. To refresh the V2 evidence while the services are running, execute `node scripts/capture-v2.mjs` from `frontend`. The capture loads demonstration scenarios, writes local experiment reports, and returns Central City to tick zero.

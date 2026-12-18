# RescueRoute V6 completion audit

The V5 baseline is `cb10fa6`, preserved at `rescueroute-v5-checkpoint`. V6 keeps the real geographic datasets and manually implemented Python and SWI-Prolog algorithms. The app starts at Park Road. The nationwide overview and bounded packs remain available through the city selector. [V5 audit](V5_COMPLETION_AUDIT.md)

## What was repaired

- A route could be complete while the map looked empty and the replay was still running. The result now takes precedence, the road route appears immediately, and the replay ends at its last recorded event. The fixed outcome bar returns to the result after the user scrolls.
- Changing inputs could leave an older result on screen. Search and comparison results are scoped to their workspace. Editing inputs clears derived outputs, and history replay keeps the recorded input separate.
- Cancellation, depth limits, disconnected routes and unsatisfiable allocations now have actionable outcomes. The browser differentiates a worker cancellation from an ordinary HTTP conflict.
- Mission preparation now uses the selected emergency. The dispatch panel reports the actual stage, closure impact, costs before and after replanning, and the terminal mission summary. Computation time, estimated road time and simulated time are distinct.
- Inspecting a local search hit no longer changes the mission hospital. Road and facility overlays have explicit switches.
- The original fresh dataset download encountered a read timeout after 99,090,432 bytes. The downloader now retries a transient transfer once within a bounded deadline and rejects incomplete bodies. In isolated Chrome the retry implementation downloaded 158,842,899 bytes, built and verified a real Swabi pack with 2,508 intersections and 5,797 directed roads, then cancelled a further update while preserving the installed pack. [Download evidence](../artifacts/v6/dataset-download.log)

## What was observed

The offline Chrome city audit selected each of the ten cities, waited for its map, found a mapped hospital, ranked accessible facilities by road travel, ran manual A*, checked the returned route and observed positive simulated vehicle movement. The evidence preserves geographic coordinates and identifies the bounded routing region for each city. [Per-city audit](../artifacts/v6/city-audit.json) · [Screenshots and recordings](../artifacts/v6/README.md)

Chrome exercised Search Lab, Compare, Optimization, Allocation, Reasoning, Scenario Builder, Operations and Reports. The evidence includes final results, route closure and hospital arrival, source-linked replay, a cancelled response fixture, and a screenshot comparison with V5. The matrix counts 48 features, with 32 verified, 14 partial, one blocked by an external dependency and one unverified. The audit records repairs to 32 of those features. [Feature and verification matrix](FUNCTIONAL_AUDIT.md)

## Timing and accuracy

On the Islamabad–Rawalpindi time objective, A* and UCS both found a 19,006.83 m route with a 1,259.95 s estimate. A* expanded 46,174 vertices and UCS expanded 63,736. Median Python compute time was 439.297 ms and 487.528 ms respectively on this machine. BFS returned 136 road edges with a 1,620.09 s travel estimate. Compute time excludes replay. Travel estimates, traffic multipliers, dispatch and vehicle motion use the simulation model. [Fresh V6 measured results](../artifacts/v6/measurements.json)

## Check results

| Check | Observed result |
| --- | --- |
| Python regression suite | 102 passed in 38.23 seconds after the final backend review. The installed FastAPI test client issued one deprecation warning. |
| Chrome regression suite | 34 distinct cases passed across the suite and a targeted rerun. The full run passed 33 cases. The archived offline case reached a hard-coded API docs port and failed there. The test now uses the configured port and passed against a separate non-default port. An earlier archived Prolog timeout also passed on reruns. |
| Ruff, ESLint and Prettier | Lint and format checks passed. |
| Vitest and production build | One frontend unit test passed. The build succeeded with bundle-size and dependency directive warnings. |
| Dependency advisory scans | npm reported zero known advisories. `pip-audit` scanned 64 Python packages and reported zero known advisories. |
| Local operation | The launcher restarted the application and the frontend proxy returned a healthy API with SWI-Prolog available. |

## Verification limits

Satellite and terrain have no configured provider. The offline tests blocked external browser traffic while the Mac network interface stayed enabled. Some individual gestures, native geolocation denial and the live online tile provider remain outside direct Chrome verification. Chrome verified geolocation with a granted permission and fixed test coordinates. The public extract was downloaded into an isolated local directory. The ordinary localhost application still uses its installed packs. Chrome verified a full download and cancellation of a subsequent update. Successful in-place replacement through Update and physical disconnection were outside this check. The browser worker cancellation UI used a controlled response. Python verified real worker cancellation and Chrome cancelled the live dataset transfer. [Recorded check output](../artifacts/v6/verification.txt)

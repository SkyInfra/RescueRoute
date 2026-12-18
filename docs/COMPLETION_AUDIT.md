# RescueRoute AI V5 completion audit

V5 preserves the V4 checkpoint at `2a2f213` on `rescueroute-v4-checkpoint`. The archived lab remains at `/legacy.html`. The latest geographical system starts with the Park Road lesson, and the city selector exposes all ten target cities and the nationwide overview. [V4 audit](V4_COMPLETION_AUDIT.md)

## Verified geographical coverage and route measurements

The regional correctness suite opened each actual routing pack, executed manual A*, checked the selected arc geometries against their endpoints, and solved the compatible resource allocation. The browser city-switch test covered Islamabad, Lahore, Karachi, and Swabi. Rawalpindi was verified as the intercity destination in the shared graph. No fully disconnected city graphs are stitched together.

On the estimated-time objective, A* and UCS both measured a **19,006.83 m** Islamabad–Rawalpindi route with **193 directed edges** and **1,259.95 seconds** of estimated travel. A* expanded 46,174 intersections and UCS expanded 63,736. BFS found a route with **136 edges**, covering **30,462.15 m** and an estimated **1,620.09 seconds**. These figures refer to the recorded endpoints, road conditions, and dataset version. They demonstrate the difference between minimum graph edges and minimum estimated time.

A set of cold pack loads measured about 63 ms for Swabi, 4.2 seconds for the shared metro pack, and 9.4 seconds for Karachi in the recorded run. This includes reading, validation and graph indexing. The metropolitan benchmark ran each search five times with tracing enabled. Median A*, UCS and BFS computation times were approximately 294 ms, 309 ms and 456 ms respectively. Browser playback and drawing are separate. [Raw route IDs, equipment allocation, timing, and coverage](../artifacts/v5/measurements.json) · [Geographical data and source](GEOGRAPHICAL_DATA.md)

## Chrome evidence

| Workflow | Observed output |
|---|---|
| Pakistan overview | Actual OSM major roads and Natural Earth context, dashed coverage, and city controls with external traffic blocked |
| Metropolitan routing | A continuous Islamabad–Rawalpindi route and the measured A* result |
| City switching | Distinct local street geometry, city names, hospitals, and real search results for Lahore, Karachi, and Swabi |
| Search Lab | Actual BFS, DFS, IDS, UCS, and A* outcomes with source inspection, replay, and JSON export. IDS depth limit produces a limit result. |
| Optimization | Hill Climbing and seeded GA results use measured road costs. The flagship went from about 450.74 s to 378.36 s under both methods. |
| Allocation | The closer simulated ambulance lacks extrication equipment. CSP assigns the compatible rescue unit. |
| Reasoning | Real SWI-Prolog bindings, Python forward conclusions, and the backward proof tree |
| Reports | Persistent execution records, replay when a trace is available, per-result JSON and CSV measurements |
| Dataset manager | Offline catalogue, verified installed data and actual graph counts |
| Park Road | Source-linked replay, simulated GPS motion, closure replanning and hospital delivery |

Screenshots and recordings are listed with the test evidence in [the artifacts index](../artifacts/v5/README.md).

## Test results

Pytest passed 100 tests. The 29 Chrome cases passed across the full regression and the focused flagship rerun, including 25 archived tests. The frontend unit test, ESLint, Prettier, Ruff and the production build passed. The production Chrome smoke observed positive simulated travel for all three assigned vehicles and a genuine replacement after a direct map click. The production build retains upstream directive and large-bundle notices. [Production fleet replanning](../artifacts/v5/production-fleet-replan.png) · [Verification summary](../artifacts/v5/verification.txt)

## Security and operational boundaries

The flagship and city-switching browser tests blocked non-loopback traffic. The Mac network interface remained enabled. Both managed services use localhost. Origins and hosts are restricted, maintenance HTTPS is bounded and restricted to the Geofabrik host, dataset identifiers and paths come from the fixed catalogue, and installation validates a staged gzip pack before replacement. The Python and npm advisory scans found zero known advisories for the scanned environments.

The nationwide display is browsing coverage. Routing stays inside the installed packs and connected Islamabad–Rawalpindi graph. The darkest and analysis views reuse geographical data. Satellite imagery and terrain elevation are unavailable. Addresses depend on the cached facility fields. Closures, traffic speed, responders and hospital capacity are simulated. Fleet movement represents concurrent dispatch on actual directed roads and waits before entering an occupied corridor. If the same unit is assigned repeatedly in one allocation, later incidents are shown as queued and need a subsequent dispatch. Active missions are process-local. Route-time estimates omit live road conditions and turn restrictions. Reasoning uses educational policies.

The geography test suite verified corrupted pack rejection, installation and recoverable removal, geographic input validation, independent city missions, no-solution inference, execution history isolation, traffic penalties, closure recovery, source linkage, and route geometry. The browser tests exercise representative workflows. The final evidence distinguishes browser checks from Python checks for the remaining test combinations.

The browser verified manager catalogue and pack verification. Local installation, corrupt input and recovery were exercised by Python tests. A complete fresh download and build through the manager controls was outside browser verification. The provisioned Geofabrik source was acquired and processed separately.

# Architecture

```mermaid
flowchart LR
    Prepare["OSMnx preparation"] --> Extract["Bundled Islamabad extract"]
    Extract --> Graph["Validated directed road graph"]
    UI["React and TypeScript"] --> API["FastAPI REST and WebSockets"]
    UI --> Map["Local MapLibre vector layers"]
    API --> Graph
    API --> Limits["Bounded Python workers"]
    Limits --> Search["Manual Python search and AI"]
    Limits --> Logic["Allowlisted SWI-Prolog queries"]
    API --> Mission["Python simulated GPS and replanning"]
    API --> SQLite["SQLite scenarios and reports"]
    Graph --> Search
    Graph --> Mission
```

The cached graph preserves OSM vertex IDs, directed and parallel edges, road geometry, and nonnegative weights. The Python search implementations reuse one adapter for transitions and geometry measures. BFS and DFS hold explicit queues or stacks. IDS repeats depth-limited DFS. UCS and A* use `heapq` with a stable insertion order and skip stale costs.

REST requests compute and return a bounded trace and complete outcome. The browser replays recorded expansion and frontier edges on MapLibre layers. Source retrieval uses an allowlist. Search cancellation uses a per-request UUID and the existing cooperative worker checks. The backend limits concurrent CPU work to two workers per process.

The simulation holds one active mission per local API process. The asyncio lock serializes mutation. Python moves along the actual edge polyline and emits position, bearing, route measurements, phase, and event changes through origin-validated WebSockets. A closure affects both directions of its exact cached corridor. A vehicle preserves a still-open partially traversed road where possible. If its current road closes, replanning starts from the last confirmed intersection. A replacement route waits for operator review before dispatch resumes. Pickup triggers a separate route to the chosen hospital access vertex.

CSP filters incident domains by equipment, type, capacity, simulated hospital resources, route reachability, and time. The solver chooses the smallest remaining domain, forward-checks future choices, and rolls back failed assignments. Route-order optimization computes each directed pair once before evaluating candidate permutations. SWI-Prolog receives fixed server-generated facts and recursively derives reachability. Python chaining provides working memory and proof results for the selected incident.

Scenarios and measured results persist to SQLite. Geographical changes and the current vehicle position are in-memory simulation state. See [geographical data](GEOGRAPHICAL_DATA.md) and the [verification audit](COMPLETION_AUDIT.md).

## V5 regional data and execution records

A fixed region type binds every geographic request to a routing pack. Islamabad and Rawalpindi share the `metro` identifier. Map browsing and detailed route overlays use separate local data products. The loader validates metadata, coordinates, bounds, lengths, IDs, geometry, and expansion size before constructing adjacency lists and a spatial bucket index. The process caches two recently loaded datasets. An active mission also holds the graph it is using. Per-region mission slots isolate runtime state, and regional scenario imports retain their dataset identifier.

The national overview draws real major roads with local Natural Earth context. The city map sends a smaller initial street layer and loads detailed streets near the viewport when zoomed in. Route and trace overlays resolve exact directed IDs through the local geometry API. Browser navigation and playback do not run the pathfinder.

Execution history stores inputs, measured computation, bounded trace and output in SQLite. The browser shows recorded replay independently of Python execution. An origin-validated live socket streams sampled backend events where computation lasts long enough to observe them. City-specific reports and execution history use bound SQL parameters.

The manager runs a single allowlisted maintenance process. It stages new compressed packs, validates them before activation, and supports cancellation and recovery. Host, origin, body, deadline, concurrency, and source allowlists remain in place.

## V7 autonomous dispatch

React sends a typed report to the local geographical API. `DispatchService` owns live missions in memory, reserves regional resources during allocation, and keeps the mission's state transitions serialized. CPU work uses background workers with shared concurrency limits and cooperative deadlines. SQLite stores terminal reports.

| Agent | Python entry point | Decision |
| --- | --- | --- |
| Emergency analysis | `dispatch_policy.analyze` | Evaluate reported facts with forward chaining, then build a backward proof for the selected capability. |
| Resource allocation | `dispatch_policy.allocate_unit` | Reject unavailable, reserved, incompatible and unreachable responders. Run the existing CSP solver on the remaining domain. |
| Hospital selection | `dispatch_policy.select_hospital` | Settle reachable hospital access nodes. Apply the allowlisted SWI-Prolog `eligible_transport/2` rule before ranking by estimated road time. |
| Route planning | `dispatch_routing.compare_routes` | Run all five searches against one directed graph and bounded conditions. Verify every edge, endpoint and shape before comparison. |
| Decision-making | `dispatch_routing.choose_route` | Minimize the selected objective. Break ties by estimated time, distance, road count and algorithm name. |
| Motion and monitoring | `emergency_orchestrator.AutonomousMission` | Reuse Python road interpolation, revalidate transport at pickup, and respond to changes on the remaining route. |
| Multi-incident optimization | `dispatch_optimization.optimize_dispatch` | Compare actual Hill Climbing and GA order costs for compatible on-site work of equal moderate priority. Queue the chosen sequence for one simulated unit. |

The autonomous UI reads completed response and transport comparisons separately. It can draw candidate geometry from the cached edges on demand. Search computation time, modeled travel time and simulated elapsed time are recorded independently. A closure on the already occupied road holds the vehicle at its exact simulated point. If an open current segment precedes a new route, movement finishes that segment before entering the replacement.

Resources, incident reports, traffic, closures, capacity and hospital capabilities are educational simulation inputs. Mapped roads and facilities come from the installed extracts. Live simulations are process-scoped. Terminal reports persist across restart.

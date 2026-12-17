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

# Architecture

```mermaid
flowchart LR
    Browser["React operations and AI labs"] -->|"REST JSON"| API["FastAPI and Pydantic"]
    API -->|"WebSocket ticks and sampled search events"| Browser
    Browser --> Pixi["PixiJS map and trace overlays"]
    API --> Worker["Bounded AI worker threads"]
    API --> Sim["Python mission and deterministic ticks"]
    Worker --> City["Shared city grid and entry costs"]
    Sim --> City
    Sim --> Dispatch["Dispatch, monitoring, rescue units"]
    Dispatch --> Worker
    Worker --> Prolog["SWI-Prolog fixed queries"]
    API --> SQLite["SQLite scenarios and reports"]
```

## State and execution

A scenario validates a rectangular 3–48 cell grid, terrain overrides, distinct entity positions, and bounded lists. Coordinates are zero-based `(x,y)`; the grid uses row-major `grid[y][x]`. East, south, west, and north define expansion order. Edges charge the entered cell. Buildings, water, and blocked cells have no traversable edge.

Simulation updates are serialized under one asynchronous lock. CPU work runs off the event loop. A tick applies scheduled incidents when their cells are unoccupied, then advances vehicles in deterministic order. An occupied next cell causes waiting. Completing the final task ends the mission and writes a summary. State updates are sent over WebSocket, while the complete latest route trace is retrieved on demand.

Search uses a shared results record with cost, expanded and unique counts, frontier maximum, elapsed computation time, and source-linked events. Browser playback simply selects events and updates overlays. Search timing with tracing includes Python trace recording, while the standalone benchmark disables traces. The benchmark never includes rendering.

The optimizer measures directed A* leg costs from the first unit to each victim and between victim pairs. CSP filters domains using capability and path costs, then uses resource accounting and forward checking. Dispatch obtains Prolog priorities and requests an assignment. When the combined CSP fails, dispatch attempts individual assignments in priority order.

## Prolog and persistence

Python translates validated scenario data into JSON fact tuples. A fixed SWI-Prolog runner asserts those facts into a new process, runs one approved predicate template, and writes JSON bindings. Tabled recursive reachability terminates on cyclic roads. Pytest runs real Prolog processes.

SQLite stores scenarios under server-generated identifiers and keeps up to 150 reports. The frontend uses relative same-origin paths through Vite and local fonts, icons, and graphics. Swagger assets are served from an explicit allowlist.

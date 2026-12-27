# Inside a dispatch

[Overview and system diagram](../README.md#architecture) · [Algorithms](ALGORITHMS.md) · [Data provenance](GEOGRAPHICAL_DATA.md)

The [React application](../frontend/src/geo/main.tsx) submits structured observations to [FastAPI](../backend/app/main.py). Python owns vehicle positions, reservations and route selection. The [MapLibre view](../frontend/src/geo/GeoMap.tsx) draws streets and overlays using the returned edge IDs. Moving a replay slider changes which events are visible, independently of vehicle motion.

## From incident to arrival

```mermaid
flowchart TD
    A["Report incident"] --> B{"Road access?"}
    B -->|No| C["Correct pin"]
    B -->|Yes| D["Infer tasks and check hospital"]
    D --> E["Assign units and compare routes"]
    E -->|No route for any unit| G["Failed"]
    E -->|Valid route| H["Dispatch and monitor"]
    H -->|Road closes ahead| J["Replan affected routes"]
    J -->|Open path| H
    J -->|No safe path| K["Hold position"]
    K -->|Reopened| J
    H -->|Pickup| M["Recheck hospital and route"]
    M -->|Available| H
    M -->|Unavailable| K
    H -->|Last arrival| N["Complete or partial"]
    classDef core fill:#102238,color:#fff,stroke:#6088aa
    classDef highlight fill:#ff7918,color:#101723,stroke:#bb5010
    class A,B,C,D,E,G,J,K,M,N core
    class H highlight
```

1. **Locate.** The [road locator](../backend/app/geography/road_snap.py) checks nearby open segments within 250 m. It projects onto polylines, reuses close junctions or splits matching edges in a temporary view. Directed splits retain corridor identity and proportional costs. [Access checks](../backend/app/agents/emergency_orchestrator.py) reject unsupported locations before dispatch.
2. **Classify.** [Rules](../backend/app/agents/response_rules.py) turn caller observations into capabilities and priority. [Dispatch policy](../backend/app/agents/dispatch_policy.py) derives proofs, evaluates mapped hospital access with simulated resources and builds one task per capability.
3. **Allocate.** The service excludes reserved units. It tries larger task subsets first and compares the summed approach times of feasible assignments it finds at that size. A missing capability is recorded even if another crew can depart. The solver does not exhaustively minimize all possible assignments.
4. **Move.** Each responder has a separate calculation. Python follows the selected polyline and checks road access before entry. In demonstration mode the current calculation waits for presentation. Only a medical transport leg requires a new hospital decision at pickup.
5. **React.** A closure applies to the corridor, including matching reverse edges. Unaffected crews keep their routes. A vehicle on an open segment can finish it before taking a replacement. A vehicle already on the closed segment holds in place. The supervised Operations workflow has separate [review controls](../backend/app/geography/mission.py).
6. **Record.** A mission with completed work and missing capabilities can finish partial. An operator can stop a run. Live motion is process-local. Terminal reports and [laboratory history](../backend/app/geography/history.py) persist in SQLite.

## Candidate selection

```mermaid
flowchart TD
    A["Shared endpoints and graph"] --> B["BFS, DFS, IDS, UCS, A*"]
    B --> C{"Valid path?"}
    C -->|No| D["Keep status only"]
    C -->|Yes| E["Measure edges"]
    D --> G{"Any valid?"}
    E --> G
    G -->|Yes| F["Minimize objective, then time, metres, edges and ID"]
    F --> H["Follow the minimum"]
    G -->|No| I["Fail or hold"]
    classDef core fill:#102238,color:#fff,stroke:#6088aa
    classDef highlight fill:#ff7918,color:#101723,stroke:#bb5010
    class A,B,C,D,E,G,H,I core
    class F highlight
```

[Route validation and ranking](../backend/app/agents/dispatch_routing.py) checks endpoints, path length, edge direction, open access and finite geometry. The primary score is `path_cost` for time, distance or hazard-adjusted routing, and `path_length` for the edge-count comparator. Autonomous policy chooses time or hazard-adjusted time. Equal scores use the ascending tuple of estimated travel seconds, metres, edge count and internal algorithm name. CPU time never breaks a tie. Identical edge sequences share one visual route.

## Graph and process boundaries

- [Network loading](../backend/app/geography/network.py) validates local extracts and builds outgoing adjacency lists. Multiple directed edges may share endpoints. Search records the exact incoming edge, preserving its shape and price. The national overview is a separate browsing layer.
- [Geographical API](../backend/app/geography/api.py) routes include `POST /api/geo/search`, `/allocation`, `/optimize` and `/reason` under the same prefix. The client loads road shapes through `/api/geo/geometry`. Job IDs support cancellation.
- [Dispatch service](../backend/app/geography/autonomous_api.py) validates `/api/geo/autonomous-location`, accepts reports at `POST /api/geo/autonomous` with HTTP 202, coordinates active entries and handles `/{id}/control` and `/{id}/disrupt`. The [autonomous panel](../frontend/src/geo/Autonomous.tsx) polls mission snapshots by ID and requests comparison traces separately. The geographical WebSocket at `/api/geo/ws` carries supervised mission changes. The `/ws` stream supplies live algorithm events matched by job ID. SQLite stores recorded outcomes separately from the active roster.
- [Sequence planning](../backend/app/agents/dispatch_optimization.py) compares visit orders for distinct, moderate-priority, compatible on-site reports. Transport missions are excluded. The Optimization lab can independently illustrate a route-order experiment on the editable scenario.
- The local launcher binds to loopback. Input models, origin checks, bounded computation and allowlisted source and knowledge queries constrain the interface. The app does not accept arbitrary Python or Prolog programs.

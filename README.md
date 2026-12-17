# RescueRoute AI

**Intelligent Emergency Response and Geospatial Decision Support System**

RescueRoute AI is a CSC 462 teaching application for COMSATS University Islamabad. It uses OpenStreetMap roads and hospital locations around COMSATS, Park Road, Chak Shahzad, and Tarlai. All emergencies, dispatch decisions, vehicle positions, road closures, and resource availability are simulated.

**Developer** Muhammad Haseeb Akhtar · **Registration** SP25-BSE-024
**Academic reference** CSC 462 Artificial Intelligence Lab Manual SP22 V3.1

![RescueRoute AI geographical operations with cached Islamabad roads](artifacts/v4/01-operations.png)

## Run locally

Install Python 3.12, Node.js with npm, and SWI-Prolog. On macOS use `brew install python@3.12 node swi-prolog` for missing prerequisites.

```bash
./scripts/rescueroute setup
./scripts/rescueroute verify
./scripts/rescueroute start
```

Open [RescueRoute AI](http://127.0.0.1:5173), [backend health](http://127.0.0.1:8000/api/health), or [API documentation](http://127.0.0.1:8000/docs). Installation downloads dependencies once. After installation the map, Python AI, SWI-Prolog, fonts, WebSockets, and SQLite use local files and loopback. Run `./scripts/rescueroute status` or `./scripts/rescueroute stop` to manage the processes.

Choose **Guided demo** for the Islamabad accident exercise or enter any of the eight workspaces. Search Lab animates manually implemented Python BFS, DFS, IDS, UCS, and A*. Operations uses simulated GPS along road geometry. Optimization, Allocation, and Reasoning expose actual state and results. The [archived teaching lab](http://127.0.0.1:5173/legacy.html) preserves the original grid exercises.

## Verify and present

```bash
./scripts/rescueroute test
.venv/bin/ruff check backend scripts
.venv/bin/ruff format --check backend scripts
npm --prefix frontend run lint
npm --prefix frontend run format
npm --prefix frontend run build
npm --prefix frontend run e2e
```

The Chrome suite starts isolated services on ports 5174 and 8001. The [demonstration guide](docs/DEMONSTRATION_GUIDE.md) has five- and fifteen-minute versions. See [the completion audit](docs/COMPLETION_AUDIT.md) for the inspected screenshots, measured results, and scope of verification.

## Documentation

- [Geographical data, license, and preparation](docs/GEOGRAPHICAL_DATA.md)
- [V4 specification](docs/V4_SPECIFICATION.md)
- [Architecture](docs/ARCHITECTURE.md)
- [AI lab traceability](docs/AI_LAB_TRACEABILITY.md)
- [Algorithm guide](docs/ALGORITHM_GUIDE.md)
- [Viva preparation](docs/VIVA_PREPARATION.md)
- [Archived V2 audit](docs/V2_COMPLETION_AUDIT.md)

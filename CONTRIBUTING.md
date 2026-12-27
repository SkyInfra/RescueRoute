# Contributing to RescueRoute AI

Follow the [local setup](README.md#quick-start). Use the platform launcher to run `verify` before starting work. Create a topic branch from `master` and keep changes focused. Include a small reproducible scenario and the expected outcome for routing or inference changes.

## Implementation conventions

- Keep algorithms and simulation state in Python. Preserve deterministic ordering, directed edge IDs and source-linked trace events. Update the educational reference clauses when changing matching semantics.
- Use TypeScript for presentation. Keep map controls keyboard accessible and distinguish replay state from live simulation state.
- Bound inputs, keep services on loopback and preserve source and query allowlists. Use synthetic incidents and omit local databases, credentials and private screenshots.
- Retain [data attribution](docs/GEOGRAPHICAL_DATA.md). Document changes to routing packs and rerun the [benchmark](docs/BENCHMARKS.md) when comparing search work.

## Checks

The full launcher test runs backend tests, lint, formatting checks, frontend unit tests, a production build and browser tests. Install Google Chrome first. The browser suite uses separate loopback ports 5174 and 8001 by default.

| Purpose | macOS | Windows PowerShell |
| --- | --- | --- |
| Full suite | `./scripts/rescueroute test` | `.\scripts\rescueroute.cmd test` |
| Backend | `.venv/bin/python -m pytest -q` | `.\.venv\Scripts\python.exe -m pytest -q` |
| Python style | `.venv/bin/ruff check backend scripts/launcher.py` | `.\.venv\Scripts\ruff.exe check backend scripts/launcher.py` |

For focused frontend work, run the following from the repository root on either platform. Use `npm.cmd` if PowerShell blocks the npm script wrapper.

```sh
cd frontend
npm run lint
npm run format
npm test
npm run build
npm run e2e -- eligibility.spec.ts
```

Review `git diff --check` and the staged diff. In the pull request include the affected workspace, inputs, actual tests and platform gaps. Keep temporary captures outside the commit.

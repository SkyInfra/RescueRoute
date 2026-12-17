# Development status

## Foundation

Initialized an empty workspace on Apple M1 with 16 GB RAM and 171 GiB free at inspection. Python 3.12, Node.js, npm, Homebrew, Git, and SWI-Prolog 11.0.3 were available. Dependencies are pinned and installed locally. The full approved brief is preserved in `docs/PROJECT_SPECIFICATION.md`.

## Implementation

Built and connected the 13 functional modules and 10 screens. Implemented all classical search, optimization, CSP, Prolog and Python inference topics. The scenario catalog has 15 deterministic demonstrations. The mission completes four rescues in 31 simulation ticks on the default complete scenario.

## Verification

Backend correctness and API coverage, frontend checks, Chrome tests and screenshots, dependency scans, and repeated real benchmarks are available. Startup, shutdown, and restart were verified on ports 5173 and 8000. See `docs/COMPLETION_AUDIT.md` for exact coverage and known limitations.

## Remaining items

The completed project supports educational local operation. The audit lists remaining interface coverage, trace retention, and allocation-model limitations. There is no configured Git remote.

## Final university demonstration audit

Opened all ten screens in Chrome and exercised the demonstration controls against isolated services. The audit produced ten new screenshots, a dedicated CSP backtracking preset, a loopback-only browser check, and five- and fifteen-minute walkthroughs. The ordinary localhost services were stopped and restarted successfully and remain running.

## V2 simulator overhaul

The current branch has a new city renderer, mission launcher, server-authoritative planning preview and a 12-step guided demonstration. The original verified checkpoint remains available at `rescueroute-v1-checkpoint`. See the [V2 completion audit](docs/V2_COMPLETION_AUDIT.md) for visual, functional and regression evidence.

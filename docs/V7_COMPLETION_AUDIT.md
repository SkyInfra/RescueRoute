# RescueRoute V7 completion audit

The V6 baseline is `b2e95a2`, preserved by the local tag `rescueroute-v6-checkpoint`. V7 opens in Autonomous Emergency Response. The manual Operations workspace, geographical labs, ten-city pack catalogue and archived grid lab remain available. [V6 audit](V6_COMPLETION_AUDIT.md)

## Verified flagship

At a 1280 × 800 Chrome viewport, the Islamabad preset produced an actual report, dispatched a simulated ambulance, showed all five measured response searches and opened a Python source line associated with a recorded expansion. A simulated closure changed the remaining route and the vehicle continued automatically. SWI-Prolog transport eligibility was revalidated at pickup. The vehicle reached the mapped hospital and Chrome exported the terminal report. The browser intercepted non-local traffic during the run. [Screenshots, recording and exported report](../artifacts/v7/README.md)

## Verification boundaries

- The autonomous educational rules choose estimated time or hazard-adjusted time. Distance and edge-count experiments are available through the laboratory or direct comparison checks. The five response searches use a bounded sequential comparison before dispatch. Each search has its own deadline. The UI shows pending analysis before comparison results arrive.
- Hospital discovery settles up to twelve named road access points in increasing estimated travel time. The teaching roster and hospital capability, capacity and availability values are simulated. The same simulated capability and capacity profile applies to each mapped hospital per incident. The simulation has no shared bed occupancy model. Directed reachability and estimated travel costs vary with the actual road graph.
- Dispatch supports simultaneous regional missions with separate compatible vehicles. The automatic sequence is restricted to equal moderate-priority, compatible on-site reports. It does not schedule transport across multiple stops.
- Pause, resume and emergency stop supervise an active simulation. Selecting a specific vehicle, hospital or algorithm remains part of the separate manual workspace.
- A disruption applies to the selected mission. A closed segment already occupied by the vehicle holds it in place. A unit stopped between intersections is reserved for the remainder of the process. Live simulations and their closures are process-scoped, and terminal reports persist in SQLite.
- The browser verified the Islamabad workflow. Compatibility across the installed packs and prior map providers has separate evidence and remaining gaps in the functional audit. [Feature evidence](FUNCTIONAL_AUDIT.md)

## Demonstration measurements

The response comparison found a 2,075.85 m route with a 194.40 s estimated travel time. The transport comparison found a 2,114.84 m route with a 183.52 s estimate. Both stages used actual directed road sequences. DFS returned a longer estimated journey on both stages. The vehicle finished the mission at Islamabad Medical Complex with 4,308.10 m travelled over 408.92 simulated seconds. The original per-leg estimates sum to 377.92 s. The closure changed the remaining response estimate from 180.01 s to 211.00 s and added a detour. [Mission report exported by Chrome](../artifacts/v7/islamabad-mission.json)


## Regional backend audit

With each dataset loaded as it is when the map opens, the autonomous backend successfully planned an incident, selected an eligible mapped hospital, ran all five searches and moved the vehicle in each of the ten installed cities. This was a local backend sample and did not complete ten browser missions. Before the bounded hospital shortlist was added, cold-start trials in Karachi and Faisalabad exceeded the analysis deadline. The rerun passed both. [Regional measurements](../artifacts/v7/region-dispatch.json)


For the Park Road three-stop on-site example, the initial order cost 450.738026 s under the road-time model. The selected GA sequence cost 378.364857 s. The sequential-dispatch test verifies that the next visit starts automatically from the previous confirmed position with the same compatible vehicle. [Optimization results](../artifacts/v7/onsite-optimization.json)


## Automated checks

| Check | Observed result |
| --- | --- |
| Python regression | 108 passed. The installed Starlette test client issued one deprecation warning. |
| Chrome regression | The complete run passed 34 of 35 cases. An archived canvas screenshot detached from the DOM during replay. The test now retries that capture, and the archived replay passed in isolation. All 35 distinct cases passed across the two runs. |
| Ruff, ESLint and Prettier | Lint and formatting passed. |
| Frontend and build | One Vitest case passed. TypeScript and the Vite production build passed, with dependency directive and bundle-size warnings. |
| Dependency advisories | npm reported zero known advisories. `pip-audit` reported zero across 64 Python packages. |
| Local restart | The launcher shut down and restarted cleanly. The API health check reported SWI-Prolog available. |

[Recorded check excerpts](../artifacts/v7/verification.txt)

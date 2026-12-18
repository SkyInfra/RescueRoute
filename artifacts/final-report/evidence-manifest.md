# Final application evidence

Application screenshots came from final Chrome verification. The selected evidence uses 1440 × 900 captures except where the regression specifies its own viewport. The separate layout matrix includes 1280 × 800 and 1920 × 1080. Verification output is a browser rendering of the actual command summaries.

| Screenshot | Workflow and scenario | Observed result | Implementation | Report chapter |
| --- | --- | --- | --- | --- |
| [command.png](screenshots/command.png) | Workspace inspection | Command bar, regional counts and the map-first workspace | `geo/main.tsx, geography/autonomous_api.py` | 9 |
| [reporting.png](screenshots/reporting.png) | Islamabad emergency | Typed geographical emergency intake | `geo/Autonomous.tsx` | 9 |
| [classification.png](screenshots/classification.png) | Seven classroom cases | Observed fire and injury facts and both response capabilities | `agents/dispatch_policy.py` | 7 |
| [allocation.png](screenshots/allocation.png) | Seven classroom cases | Distinct compatible ambulance and fire brigade allocations | `agents/dispatch_policy.py` | 7, 10 |
| [ambulance.png](screenshots/ambulance.png) | Medical | Medical vehicle with recorded road-search events | `geography/mission.py` | 10 |
| [fire.png](screenshots/fire.png) | Building fire | Fire brigade with actual directed route and exploration | `geography/mission.py` | 10 |
| [specialized-rescue.png](screenshots/specialized-rescue.png) | Seven classroom cases | Collapse dispatch with compatible specialized rescue and medical teams | `agents/response_rules.py` | 7 |
| [combined-response.png](screenshots/combined-response.png) | Fire-and-injury collision | Simultaneous ambulance and firefighting response on the map | `agents/emergency_orchestrator.py` | 10 |
| [bfs.png](screenshots/bfs.png) | Medical | FIFO search operations and current road | `algorithms/bfs.py` | 6 |
| [dfs.png](screenshots/dfs.png) | Medical | Branch-stack exploration and depth | `algorithms/dfs.py` | 6 |
| [ids.png](screenshots/ids.png) | Medical | Repeated depth-limited search evidence | `algorithms/ids.py` | 6 |
| [ucs.png](screenshots/ucs.png) | Medical | Priority-queue and cumulative-cost evidence | `algorithms/ucs.py` | 6 |
| [astar.png](screenshots/astar.png) | Medical | Heuristic search and actual g, h and f | `algorithms/astar.py` | 6 |
| [combined-search.png](screenshots/combined-search.png) | Geographical AI laboratory | Geographical algorithm comparison using common inputs | `geo/GeoMap.tsx` | 8 |
| [side-by-side.png](screenshots/side-by-side.png) | Medical | Two synchronized BFS and A* exploration maps | `geo/AutonomousExploration.tsx` | 8 |
| [table.png](screenshots/table.png) | Medical | Five search rows and objective-based highlighted route | `geo/AutonomousRoutes.tsx` | 9 |
| [performance.png](screenshots/performance.png) | Building fire | Measurement charts for the fire brigade | `geo/AutonomousRoutes.tsx` | 8 |
| [selected-route.png](screenshots/selected-route.png) | Islamabad emergency | Vehicle selected path on the road network | `agents/dispatch_routing.py` | 9 |
| [moving.png](screenshots/moving.png) | Islamabad emergency | Simulated movement along actual selected geometry | `geography/mission.py` | 7 |
| [closure.png](screenshots/closure.png) | Fire-and-injury collision | Replacement comparison for the affected vehicle | `agents/emergency_orchestrator.py` | 10 |
| [route-history.png](screenshots/route-history.png) | Seven classroom cases | Affected path and its updated measurements beside the active fleet | `geo/Autonomous.tsx` | 10 |
| [hospital.png](screenshots/hospital.png) | Geographical AI laboratory | Arrival on the geographical hospital route | `agents/dispatch_policy.py` | 7, 10 |
| [hill.png](screenshots/hill.png) | Geographical AI laboratory | Hill Climbing sequence and improvement | `algorithms/hill_climbing.py` | 6, 11 |
| [ga.png](screenshots/ga.png) | Geographical AI laboratory | Seeded Genetic Algorithm generation and fitness | `algorithms/genetic_algorithm.py` | 6, 11 |
| [csp.png](screenshots/csp.png) | Geographical AI laboratory | Valid geographical allocation and actual constraints | `algorithms/csp.py` | 6 |
| [prolog.png](screenshots/prolog.png) | Geographical AI laboratory | Actual SWI-Prolog eligibility output | `knowledge_base/rules.pl` | 6 |
| [forward.png](screenshots/forward.png) | Geographical AI laboratory | Forward chaining derived result | `expert_system/forward_chaining.py` | 6 |
| [backward.png](screenshots/backward.png) | Geographical AI laboratory | Backward chaining proof | `expert_system/backward_chaining.py` | 6 |
| [mission.png](screenshots/mission.png) | Seven classroom cases | Completed medical mission and preserved outcomes | `geo/Autonomous.tsx` | 10 |
| [unavailable.png](screenshots/unavailable.png) | Seven classroom cases | Unavailable engine and explicitly missing firefighting capability | `agents/emergency_orchestrator.py` | 10 |
| [astar-source.png](screenshots/astar-source.png) | Medical | Source-linked A* frame with actual heap metrics | `algorithms/astar.py` | 6, 8 |
| [recursive.png](screenshots/recursive.png) | Geographical AI laboratory | SWI-Prolog recursive directed reachability | `knowledge_base/rules.pl` | 6, 12 |
| [archive.png](screenshots/archive.png) | Seven classroom cases | Autonomous report archive and saved responder outcomes | `geo/Autonomous.tsx` | 9, 10 |
| [presentation.png](screenshots/presentation.png) | Classroom presentation mode | Actual simulator shortcuts and regional command counts | `geo/Autonomous.tsx` | 9 |
| [verification.png](screenshots/verification.png) | Submission checks | Actual Python, Chrome, frontend and advisory outcomes | Test and build commands | 13 |

[Measurements](measurements.json) · [Verification excerpts](verification.txt) · [Viewport matrix index](layout/README.md)

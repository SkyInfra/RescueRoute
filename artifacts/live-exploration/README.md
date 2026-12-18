# Autonomous geographical search evidence

Recorded in Chrome at 1280 × 800 with external requests blocked. The simulations used the locally installed OpenStreetMap road extract. The videos show the actual Python search replay, automatic selection, geographical navigation, and each simulated mission outcome.

| Scenario | Recording | Screenshots | Exported report |
| --- | --- | --- | --- |
| Ambulance | [Medical emergency](ambulance.webm) | [Combined exploration](ambulance-exploration.png) · [Final comparison and selected route](ambulance-comparison.png) · [A* Python source](astar-source.png) · [Synchronized BFS and A*](synchronized-exploration.png) | [Mission report](ambulance-mission.json.gz) |
| Fire brigade | [Building fire](fire.webm) | [Fire brigade exploration](fire-exploration.png) · [Performance charts](fire-performance.png) | [Mission report](fire-mission.json.gz) |
| Combined response | [Accident with injuries and fire](combined.webm) | [Combined response](combined-exploration.png) · [New exploration after closure](replacement-exploration.png) | [Mission report](combined-mission.json.gz) |

[Per-algorithm measurements](measurements.json) · [Automated check excerpts](verification.txt) · [Demonstration guide](../../docs/DEMONSTRATION_GUIDE.md#live-geographical-exploration)

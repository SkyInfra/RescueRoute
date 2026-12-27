# A tour of RescueRoute AI

[Project](../README.md) · [Watch the dispatch](assets/demo/rescueroute-demo.webm) · [How the system works](ARCHITECTURE.md)

Captured in Google Chrome at 1440 × 900 using the bundled Islamabad map. Open any image for full detail. The autonomous case and laboratory runs use separate inputs.

## 1. Autonomous response

A road accident with injuries and active fire sends an ambulance and a fire engine. The supervisor paused the simulation to inspect the selected route and the five search outcomes. A later closure affected only the ambulance.

![Autonomous response](assets/screenshots/autonomous-response.png)

## 2. Operations

A supervised dispatch is driving to the emergency. The map and mission readout track the active leg.

![Operations](assets/screenshots/operations.png)

## 3. Search Lab

A* replay is paused partway through the trace. Compare explored edges and pending work with the computed path and final metrics.

![Search laboratory](assets/screenshots/search-laboratory.png)

## 4. Compare

A*, UCS and BFS use the same endpoints. The maps expose different exploration patterns even when the final paths coincide.

![Algorithm comparison](assets/screenshots/algorithm-comparison.png)

## 5. Optimization

A genetic run reduces the estimated cost of the three-stop order by 72.37 seconds. [Reproduce the experiment](BENCHMARKS.md#visit-order).

![Route optimization](assets/screenshots/route-optimization.png)

## 6. Allocation

The solver finds a complete three-incident assignment. Inspect which vehicle survived domain filtering for each task.

![CSP allocation](assets/screenshots/resource-allocation.png)

## 7. Reasoning

Forward chaining derives a dispatch candidate. The panel shows rejection reasons for other vehicles and the working facts used in the decision.

![Knowledge-based reasoning](assets/screenshots/reasoning.png)

## 8. Scenario Builder

Edit equipment, vehicle type, simulated capacity and hospital conditions before rerunning the same experiment.

![Scenario Builder](assets/screenshots/scenario-builder.png)

## 9. Reports

The selected completed accident lists the ambulance and fire brigade. The execution history below includes measured algorithm runs with a CSV download. The mission has a separate JSON export.

![Reports](assets/screenshots/reports.png)

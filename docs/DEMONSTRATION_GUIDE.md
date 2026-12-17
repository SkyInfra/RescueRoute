# University demonstration

Start RescueRoute with `./scripts/rescueroute start` and open [Command Center](http://127.0.0.1:5173/#command) in Chrome. Start with a fresh mission by using **Reset** in Live Simulation if a rehearsal left it paused or complete. The scenarios, map, Python source, and Prolog rules are local. The [manual examples](DEMONSTRATION_EXAMPLES.md) give the first few decisions to explain on paper.

## Five-minute demonstration

| Time | Do this | Explain this |
|---|---|---|
| 0:00–0:30 | Open **Command Center** and point to units, victims, and incidents. | Python owns the simulation state. The browser draws it and sends commands. |
| 0:30–1:45 | **Comparison Arena** → **Weighted Terrain** → keep BFS, UCS, and A* → **Compare algorithms**. Advance with **Next step**. | BFS chooses six moves costing 41. UCS and A* each choose eight moves costing 8. Here A* expands 9 nodes and UCS expands 69. |
| 1:45–2:45 | **Search Laboratory** → **Weighted Terrain** → **A*** → **Run search** → **Jump to event** → **relax**. Point to the queue, the highlighted source line, and the orange current-cell outline. | Entering the first hazard gives `g=8, h=5, f=13`. The cheaper neighbor enters later with `g=1, h=7, f=8` and takes priority. |
| 2:45–4:00 | **Live Simulation** → **Dynamic Road Blockage** → **Load / restart scenario** → **Step** twice. Select **Inspect latest route**. | At tick 2 Python closes cell `(4,5)` and calculates a path around it. The event timeline records the recalculation. |
| 4:00–5:00 | **Knowledge Base** → **Prolog and Expert Reasoning** → **Recursive hospital reachability** → **Execute query**. Read the `reachable/2` clause below the graph. | Unification binds each unit to reachable hospitals. Tabled recursion traverses a road graph with cycles. |

## Fifteen-minute demonstration

| Time | Do this | Explain this |
|---|---|---|
| 0:00–1:00 | **Command Center** → **Open live simulation**. Point to the counters and incident timeline. | Vehicles, victims, routes, and ticks come from the local Python service. |
| 1:00–2:00 | **Search Laboratory** → **BFS Shortest Path** → **BFS** → **Run search** → **discover**. | Queue order creates wavefront expansion. The predefined route has eight moves and cost 8. |
| 2:00–3:00 | Choose **DFS Exploration** and **DFS**. Jump to **backtrack**. Open **Search tree and parent relationships**. | The stack follows one branch. Backtracking removes a dead end before continuing. |
| 3:00–4:00 | Choose **IDS Depth Search** and **IDS**. Run at limit 3, then at limit 4. Jump to **cutoff**. | Each depth pass restarts exploration. The first run reports the limit and the second finds four moves. |
| 4:00–5:30 | **Comparison Arena** → **Weighted Terrain** → **Compare algorithms**. Back in **Search Laboratory**, run A* on the same preset and jump to **relax**. | Compare cost and expanded nodes. Show the priority queue, `g+h=f`, and the actual `heappush` and trace lines in the inspector. |
| 5:30–7:00 | **Live Simulation** → **Dynamic Road Blockage** → load, then step twice. Resume briefly and pause. | The unit moves along an actual Python path. The second tick changes the map and excludes the blocked cell from the replacement route. |
| 7:00–8:00 | **Rescue Optimization** → **Hill Climbing Optimization** → **Hill Climbing** → **Optimize route**. Jump to **candidate**, then **accept**. | All pairwise swaps are evaluated. A strict cost improvement is accepted until the search reaches a local optimum or its limit. |
| 8:00–9:30 | **Genetic Algorithm Optimization** → **Genetic Algorithm**. Set population 4, generations 2, mutation 1, crossover 1, seed 42, then run. Jump to **generation**, **crossover**, **mutation**, and **survivors**. | Open **Population and fitness** on the generation event. Explain `1/(1+cost)`, preserved genes, swap mutation, and elite survival. |
| 9:30–11:00 | **Resource Allocation** → **CSP Backtracking** → **Solve allocation**. Jump to **reject**, **empty domain**, and **backtrack**. | Choosing `a → first` makes both remaining variables depend on `third`. Explain why the solver restores capacity and retries `a → second`. |
| 11:00–12:00 | **Knowledge Base** → **Prolog and Expert Reasoning**. Run **eligible(Vehicle, Victim)**, then **Recursive hospital reachability**. | Show six eligibility bindings, then the recursive rule and its derived graph edges. |
| 12:00–13:00 | **Expert System** → forward chaining, then backward chaining with goal `victim_01:high_priority`. Switch to Prolog mode and run again. | Show a newly derived fact, a proof leading to the known fact, and Prolog’s priority recommendation. |
| 13:00–14:00 | **Live Simulation** → **Complete Disaster Mission** → load → speed **5×** → **Start mission**. | The default run completes four rescues in 31 simulation ticks with three genuine replans. |
| 14:00–15:00 | **Mission Analytics** → **Refresh results** → report type **mission** → open the latest entry. Open **Scenario Editor** and point to import and export. | The app stores a real mission report. A manually checked example is useful for correctness, while benchmarks compare algorithms on identical maps. |

If a step goes wrong, use **Load / restart scenario** for live missions or rerun the selected algorithm on its preset. The updated [screenshots](../artifacts/demo/01-command-center.png) are a visual backup. The [completion audit](COMPLETION_AUDIT.md) records the test scope and limits.

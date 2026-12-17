# University demonstration

Allow 12–15 minutes. Start with `./scripts/rescueroute start` and open [the simulator](http://127.0.0.1:5173).

| Time | Screen and controls | Expected observation |
|---|---|---|
| 0:00–1:00 | Open **Command Center**, then **Live Simulation**. | The default complete mission contains four victims, three units and four incidents present at tick zero. |
| 1:00–2:00 | **Search Laboratory** → **BFS Shortest Path** → BFS → **Run search**. Select **Next step**. | The FIFO queue expands outward. The code panel selects the actual Python call that emitted the event. |
| 2:00–3:00 | Load **DFS Exploration** and choose DFS. Seek the trace and open **Search tree and parent relationships**. | A stacked branch is followed until a dead end triggers backtracking. |
| 3:00–4:00 | **Comparison Arena** → **Weighted Terrain**. Keep BFS, UCS and A*. Select **Compare algorithms**. | BFS returns six moves at cost 41. UCS and A* use an eight-move detour costing 8. The chart reflects measured expansions. |
| 4:00–5:00 | **Search Laboratory** → **IDS Depth Search** → IDS. Set depth 3, run, then set depth 4 and run. | The first run reports the depth limit. The second finds the four-move solution. |
| 5:00–6:30 | **Live Simulation** → **Dynamic Road Blockage** → **Load / restart scenario** → **Step** twice. | A road closes at tick 2. The event timeline records replanning. Open **Inspect latest route** and replay the calculation. |
| 6:30–8:00 | **Rescue Optimization** → **Genetic Algorithm Optimization** → **Compare methods**. Switch to Genetic Algorithm and run again to inspect its population trace. | Both strategies score the same initial order with traversable leg costs. Fixed seed 42 makes the GA repeatable. |
| 8:00–9:00 | **Resource Allocation** → **CSP Equipment Constraint** → **Solve allocation**. Repeat with **Unsatisfiable CSP**. | The nearest unit lacks extrication gear. The valid solution uses unit 02. The second scenario reports an empty domain. |
| 9:00–10:00 | **Knowledge Base** → **Prolog and Expert Reasoning** → eligible template → **Execute query**. | Real Prolog returns six variable bindings and graph edges. Switch to hospital reachability to inspect recursive relationships. |
| 10:00–11:00 | **Expert System** → run forward chaining. Choose backward chaining and query `victim_01:prioritize`. Then run Prolog mode. | Forward chaining derives priority from critical severity. Backward chaining shows the proof. Prolog returns priority and eligible vehicles. |
| 11:00–13:00 | **Live Simulation** → **Complete Disaster Mission** → load → set speed to 3× → **Start mission**. | Three routes replan after the scheduled blockage. The deterministic default run rescues four victims in 31 ticks. |
| 13:00–14:00 | **Mission Analytics** → **Refresh results**. Export CSV or JSON and show `artifacts/benchmarks.json`. | The stored report contains real simulated and measured values. Discuss occupancy waiting and bounded search. |

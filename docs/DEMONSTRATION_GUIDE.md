# RescueRoute V2 university demonstration

Run `./scripts/rescueroute start` and open [the mission launcher](http://127.0.0.1:5173). Use [Start guided demonstration](http://127.0.0.1:5173/#command?tour=0) to follow all 12 steps. Each step opens the existing screen with its demonstration settings. Use **Run** and **View Python Code** in the guide bar or the controls on the screen. The [hand-worked examples](DEMONSTRATION_EXAMPLES.md) support the explanation.

## Five minutes

| Time | Action | What the audience should see |
|---|---|---|
| 0:00–0:40 | Show the launcher’s Central City preview. Point out the hospital, medic, fire engine and trapped victims. | A street incident changes the available routes, and each victim requires specific resources. |
| 0:40–1:50 | Open **Comparison Arena**, choose **Weighted Terrain**, and compare BFS, UCS and A*. Move the synchronized timeline. | BFS uses six moves at cost 41. UCS and A* each use eight moves at cost 8. Explain the cheaper detour and the observed expansion counts. |
| 1:50–3:40 | Return to the launcher, click **Start rescue mission**, then **Run AI**. Pause the trace or step through it. Use **View Python Code** and **Show final route**. Step twice or start moving. | The selected algorithm computes at tick zero, stationary units receive actual routes, and the medic holds at tick 2 while Python finds a replacement path around the road closure. |
| 3:40–5:00 | Resume the mission at a faster speed under **Scenario, speed & advanced controls**. Open **Mission Analytics** and refresh. | Four rescues appear in the deterministic default mission. The report is generated from the mission rather than a preset result. |

## Fifteen minutes

| Time | Action | Explanation |
|---|---|---|
| 0:00–1:00 | Start the guide and introduce the district map. Switch the map to educational grid mode. | Both views describe the same environment. Grid mode exposes cell coordinates and terrain weights. |
| 1:00–2:20 | Run BFS. Jump to **discover** and inspect the FIFO queue, layer depth, and outward expansion on the map. | FIFO visits nearby streets before farther streets and minimizes moves under an unweighted objective. |
| 2:20–3:25 | Run DFS. Jump to **backtrack**. | The active branch follows the stack until a dead end forces an undo. |
| 3:25–4:20 | Run IDS at depth 3, then depth 4 on its preset. Jump to **cutoff**. | Each iteration restarts at a larger limit. A four-step solution becomes reachable at depth four. |
| 4:20–6:15 | Run UCS and A*. Compare them on Weighted Terrain against BFS. Inspect a relaxation and its actual `g+h=f`. | Cost and edge count are different objectives. The recorded A* queue prioritizes its estimated total cost. |
| 6:15–7:20 | Run Hill Climbing and jump to **candidate**, then **accept**. | The working route changes using actual shortest leg routes. The selected swap lowers the overall visiting cost. |
| 7:20–8:40 | Run the Genetic Algorithm, then jump to **crossover**, **mutation**, and **survivors**. Open **Population and fitness** on a generation event. | Match the colored patient tokens to the parents, child and preserved elite. The equations use actual route costs. |
| 8:40–10:00 | Run **CSP Backtracking** and inspect **reject**, **empty domain**, and **backtrack**. | The board’s red candidate violates a constraint. Retrying after an empty domain produces the final assignment. |
| 10:00–11:15 | Execute **Which vehicles can rescue the victims?**, then **Which posted locations are reachable?** | Highlight the actual Prolog goal, bound variables, and graph relations returned from SWI-Prolog. |
| 11:15–12:20 | Run the expert system and choose **Why this decision?**. Try backward mode with `victim_01:high_priority`. | The selected conclusion follows an actual fired rule or proof tree. |
| 12:20–15:00 | Launch Central City, run AI, review the route, and release the units. Step through tick 2, then finish at 5× and inspect the report. | Show Prolog reasoning, CSP assignments, initial routes, a held medic, replanning, pickup, and completed deliveries. |

Use [the audit](V2_COMPLETION_AUDIT.md) for backup screenshots and real movement evidence. If a mission is already in progress, select **Reset** before **Run AI**. For an independently controlled road closure, select the **Roadblock** brush and click the next street in the route.

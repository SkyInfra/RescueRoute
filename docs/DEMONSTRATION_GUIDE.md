# RescueRoute AI university demonstration

Run `./scripts/rescueroute start` and open [RescueRoute AI](http://127.0.0.1:5173). Use **Guided demo** to navigate the eight presentation stages. To recreate the original accident after editing it, use **Scenario Builder → Restore flagship scenario**. Begin with A* and Estimated time selected.

## Five minutes

| Time | Action and explanation |
|---|---|
| 0:00–0:40 | Point to COMSATS, Park Road, and the hospital selector. Show the simulation and offline cache indicators. Explain that the selected hospital's road access is a nearby mapped vertex. |
| 0:40–1:25 | Run **Reasoning → Python KB · eligibility**. Show the `rescue_02` binding. Run **Allocation → Run CSP** and read the rejection for `medic_01`, which lacks extrication equipment. |
| 1:25–2:20 | Run A* in **Search Lab**, pause, then drag a few steps. Find a relaxation and open **View AI code**. Read `g`, `h`, and `f` beside the emitting line. Toggle **Route** to reveal the path. |
| 2:20–3:55 | In **Operations**, **Prepare route**, then **Dispatch vehicle**. Close `1674164806:5136463888:0` using the route segment chooser or its blue map segment. The vehicle holds, the previous line becomes dashed, and the route metrics show the change. Resume and point out simulated pickup and hospital transport. |
| 3:55–5:00 | Show the completed mission in **Reports**. Open **Compare** and run A*, UCS, and BFS from the same endpoints. Point to measured expansion, distance, and estimated time. |

## Fifteen minutes

| Time | Action and explanation |
|---|---|
| 0:00–1:30 | Trace the data boundary and mapped facilities. In Scenario Builder choose Set location, click a real road, and read the snap distance. Restore the flagship scenario. |
| 1:30–3:15 | Run Python KB eligibility and recursive reachability. Explain unification with the returned incident and vehicle IDs. Run forward and backward chaining to show working memory, derived policy conclusions, and the proof. |
| 3:15–4:45 | Run CSP. Step through the equipment rejection and displayed domains. Set hospital capacity to zero in Scenario Builder and rerun to demonstrate an unsatisfiable transport constraint. Restore afterward. |
| 4:45–7:45 | Run BFS, DFS, and IDS in Search Lab. Compare the FIFO queue, branch stack, and IDS cutoff. Set IDS depth to 1, then 16. Run UCS and A*, compare their costs, and inspect the actual g, h, f and heap. |
| 7:45–9:45 | Run Hill Climbing and replay a swap candidate. Run GA with seed 42 and find generation, crossover, mutation, and survivors. Open the recorded values to explain fitness and elitism. |
| 9:45–12:45 | Prepare and dispatch A*. Pick the closure identified in the short demo. Ask why the original route is invalid. Resume to complete pickup and hospital transport. Try the first edge on a fresh mission to show the no-alternative case. |
| 12:45–15:00 | In Compare, run the three default algorithms and discuss why measured expansion and costs can differ. Open a Python source pane. In Reports, open the completed mission and export JSON. |

The control to dispatch remains disabled until the Python route is ready. The route selector provides a repeatable closure while the map tool supports direct road selection. Use the [hand-worked examples](VIVA_PREPARATION.md) and the [completion audit](COMPLETION_AUDIT.md) to prepare.

## V5 multi-city demonstration

Start on Park Road and keep the original short walkthrough for a guaranteed finite search replay. Open **Presentation** for classroom legibility. The new final output stays above the technical event details and can be exported as JSON.

1. Open the city selector and **Browse Pakistan** with external networking blocked. Point to the local major roads and dashed installed regions.
2. Select **Islamabad**, then **Route Islamabad ↔ Rawalpindi** in Operations. Show the real continuous route, estimated travel time, and the highlighted final A* result.
3. Switch to **Karachi** or **Lahore**. Search for a hospital or road, run A* on the local lesson, and inspect the source-linked candidate table. This switch uses a different road network.
4. Restore **COMSATS / Park Road classroom pack**. Rank mapped hospitals using the three criteria. Toggle fleet dispatch to see eligible simulated responders. Use the original closure and resume sequence for the single-vehicle case.
5. In Scenario Builder apply heavy congestion to a real road. Compare the measured UCS and A* time costs. In Reports reopen or export a recorded result.

For the fifteen-minute presentation, spend two minutes on the country view and intercity route, four on the existing search sequence, three on optimization and CSP, two on rule bindings and the Python proof, and four on dispatch and reports.

## V6 presentation flow

Open the local app and start on the Park Road example. In **Search Lab**, choose A* and press **Run algorithm**. Point to the blue route and the **Route found** result without waiting for replay. Show the measured distance and estimated travel time. Pause playback and use **Inspect source** to match an actual execution event and values.

For the five-minute demonstration, spend about one minute on this workflow, one minute comparing BFS, UCS and A*, one minute opening real CSP and knowledge base results, and two minutes on an active mission and closure. In Operations pick the simulated accident, prepare the route, dispatch, then choose a road on the remaining route. Compare the stated old and new costs and resume on the new route. The completed mission shows traveled distance, simulated duration and planned travel estimate separately.

For the fifteen-minute version, use the detailed lesson sequence above. Add a shallow IDS failure, inspect a genetic crossover and a backward proof, then open a saved run from Reports. Use the fixed **View result** control to return to the conclusion after reading details. The [V6 screenshots and recordings](../artifacts/v6/README.md) show the checked workflows.

## V7 autonomous workflow

Open the default workspace and choose **Autonomous AI Emergency Response — Islamabad**. The incident is accepted and the application automatically selects a responder, hospital and response route. The resulting mission starts moving when planning finishes.

For five minutes, use the Islamabad preset. Read the response comparison and select a candidate to show where its path differs. Open **Introduce a simulated road disruption** and choose `1674164806:5136463888:0` while it is still ahead. Press **Close road** and compare the old and new estimates. Use a higher simulation speed to reach hospital transport and export the terminal report. Expand the hospital entry in the decision timeline to open its evidence.

For fifteen minutes, add an incident set by clicking the map, unpack the CSP rejection reasons and knowledge base bindings, and review the source. Pause at a suitable point to inspect the ongoing mission, then resume. After the active mission finishes, choose **Report another emergency** and **Run optimized on-site visits** to compare the two optimizers. Open **Search Lab** to explain one A* frontier and an IDS depth cutoff.

## V8 map-first walkthrough

1. Open the default Autonomous workspace. Click **Choose location on map**, or search for `33.6501, 73.1579` and click **Use as emergency location**. Use the medical category and press **Report Emergency**.
2. Watch the comparison populate with five searches. Read the green **AI SELECTED ROUTE** and its objective cost. In this example, several searches return the same directed road sequence. The contrasting DFS route comes from the actual returned edges.
3. Watch the vehicle icon move on the outlined green road. Explain the difference between estimated road travel and algorithm computation time.
4. Open **Introduce a simulated road disruption**, choose `1674164806:5136463888:0` before reaching it, and click **Close road**. Use **Updated route comparison** to show the new result, then show the old and new estimates and the continued movement.
5. Let the vehicle reach the emergency, select speed **4×** if needed, and watch the transport stage. At completion review both measured travel legs and click **Export mission report**.

In a longer demonstration, toggle a grouped route in the legend, open **Recorded search source**, and show the emitting Python line. Use Reasoning for the Python knowledge base and the lab workspaces to inspect the full queue, stack, priority heap and heuristic traces.

## Final ten-minute presentation

Run `./scripts/rescueroute verify` and `./scripts/rescueroute start`, then open [the local app](http://127.0.0.1:5173). Initial installation uses `./scripts/rescueroute setup`. Use the default Park Road pack. The flagship recording combines the first two demonstrations.

| Time | Demonstration and exact actions | What to explain |
| --- | --- | --- |
| 0:00–3:00 | **Demo 1. Autonomous response.** Click **Autonomous AI Emergency Response — Islamabad**. Alternatively use **Find a mapped location**, enter `33.6501, 73.1579`, choose **Use as emergency location**, and press **Report Emergency**. Pause briefly for discussion if needed, then resume. | Point to the simulated resource allocation, the five measured results, the equivalent road sequences and the green selection. Distinguish travel estimate from Python compute time. |
| 3:00–6:30 | **Demo 2. Closure and hospital transport.** Continue the same mission while closure edge `1674164806:5136463888:0` is still ahead. Use **Introduce a simulated road disruption** and **Close road**. After the replacement appears, select simulation speed **4×** and wait for the final report. | Compare the remaining cost, the changed line, automatic continuation, pickup and hospital revalidation by the Python knowledge base. Open and export the final report. If presenting Demo 2 separately, restart the local services to restore the simulated responder positions before starting a fresh mission. |
| 6:30–10:00 | **Demo 3. Compatible multiple emergencies.** With the flagship complete, open **Report another emergency**, then **Run optimized on-site visits**. Set simulation speed **4×**. Open **Allocation** and run CSP to show the three-incident assignment. Open **Reasoning** and run **Python KB · recommendations**, then **Python · backward chaining** and **Why this decision?** | Compare initial and optimized order. Both optimizers measured the same improved cost. The dashboard follows the admitted visits automatically. Explain equipment and reservation constraints, a knowledge base binding and a Python proof. |

The app uses real road geometry. The dispatch, hospital capabilities, road changes and patient transport are simulated. [Recorded demonstrations and exact results](../artifacts/acceptance/README.md)

## Multi-emergency scenarios

Open **Autonomous** and start with the COMSATS / Park Road pack. Use a mapped location or enter the latitude and longitude in **Find a mapped location** then choose **Use as emergency location**. On a fresh local session the Park Road field example near `33.6501, 73.1579` can reproduce the closure. Use **4×** after showing the planning output if presentation time is limited.

| Scenario | Report and what to inspect |
| --- | --- |
| Medical emergency | Select **Medical emergency**. An ambulance plans both response and hospital transport. Open the final report to inspect pickup and arrival. |
| Building fire | Select **Building fire** and mark **None reported by caller** in **Injured people**. The fire brigade route and its symbolic on-site completion appear. |
| Road accident with injuries | Select **Road accident** and mark injuries **Reported**. The response requires an ambulance. |
| Road accident with fire and injuries | Select **Road accident**, mark injuries **Reported**, and check **Active fire**. The map draws both vehicles' routes. Use each vehicle comparison button to show its five searches. |
| Building collapse with trapped injured people | Select **Building collapse**, mark injuries **Reported**, and check **Trapped people**. Inspect the separate ambulance and rescue responses and completion. |
| Combined event and closure | Start the combined road accident on Park Road before responders pass the affected segment. Under **Introduce a simulated road disruption**, close `1674164806:5136463888:0` if it is present and ahead. The ambulance replans while the fire brigade retains its route. If previous missions changed vehicle positions, restart the local services to return to the staged roster. |
| Missing vehicle | Report a building fire and pause its simulated fire brigade. Open **Report another emergency**, then report a road accident with injuries and active fire. The new report displays missing firefighting and dispatches an eligible ambulance. Finish or stop the first simulation afterward. |

For a short presentation, use the combined case through closure, then show the missing-engine report. Expand the analysis event to compare actual knowledge base bindings with the Python proofs. All on-site operations are symbolic educational outcomes.

## Live geographical exploration

1. In **Autonomous**, set the Islamabad incident point to `33.6501, 73.1579`. Use the medical category and report an injury. Wait for the ambulance and five rows. Distinguish seconds of estimated vehicle travel from milliseconds of computation.
2. Find **Geographical search exploration** under the comparison. Pause the trace while the ambulance moves. Step through BFS enqueue and dequeue events. Switch **Inspect algorithm** to A* to read `g`, `h` and `f`, then open the corresponding Python line. Select **Side-by-side comparison** and compare BFS with A* at the same recorded step.
3. For a building fire, use `33.655, 73.152` and select no injuries. Show the fire brigade's own searches, outlined green route and symbolic on-site completion.
4. For a combined accident, select an injury and **Active fire**. Switch between the ambulance and fire brigade buttons. An upcoming road closure on just the ambulance's route triggers a new comparison. Show the replacement cost and choose the original response under **Recorded calculation** to replay it.
5. Let the responders complete and export the mission report. The browser can replay only the recorded events. The final rows report the measurements for the entire computation, including when an algorithm exhausts its search or reaches its limit.

[Separate offline recordings for all three demonstrations](../artifacts/live-exploration/README.md)

## Classroom shortcuts and report archive

Enable **Presentation**, then open **Classroom scenarios** in Autonomous. The medical, building-fire and fire-and-injury presets send genuine incident reports in the Park Road pack. **Close road ahead** applies a closure to the inspected responder’s current route when enough road segments remain. **Test unavailable fire brigade** submits a second fire incident while a brigade is assigned, so availability depends on the first mission still holding the resource. Pause the simulation if the instructor needs both states on screen. The optimized-visits and expert-reasoning shortcuts invoke their normal backend workflows.

In **Reports**, choose an item under **Autonomous mission reports** to show the actual classification, capability coverage and responder outcomes. Use **Download autonomous JSON** for the full decision and route evidence.

[Final screenshot manifest](../artifacts/final-report/evidence-manifest.md)

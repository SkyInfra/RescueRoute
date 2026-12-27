# Viva preparation

## Small examples to work by hand

### Directed road search

Use the following teaching example. Node labels are aliases for a small hypothetical graph.

| Directed segment | Time cost |
|---|---:|
| S → A | 4 |
| S → B | 1 |
| A → G | 5 |
| B → C | 1 |
| C → G | 2 |

With neighbours listed A then B, BFS finds S → A → G in two segments. DFS also reaches that branch first. IDS cuts off at depth 1 and finds S → A → G at depth 2. UCS finds S → B → C → G at cost 4. For A* assign lower bounds S=3, A=4, B=2, C=1, G=0. From S, B gets `g=1, h=2, f=3`, while A gets `g=4, h=4, f=8`. Closing C → G makes UCS and A* choose the cost-9 route. The geographical app uses Haversine rather than the teaching example's assigned estimates.

### Ordering rescue visits

Assume a depot and two incidents. Depot → X costs 5, X → Y costs 4, Depot → Y costs 2, and Y → X costs 3. The first order totals 9 and the swapped order totals 5. Hill Climbing accepts the swap. The genetic fitness values are 1/10 and 1/6. For order crossover with three incidents, take the middle gene B from [A, B, C] and fill the blanks in the order of [C, A, B]. The child is [C, B, A]. Swapping the first and last genes gives [A, B, C]. Elitism retains the best evaluated chromosome.

### Resource constraints and logic

With domain Accident={Rescue}, Medical={Ambulance, Rescue}, battery/time budget for one dispatch each, MRV selects Accident first. Forward checking leaves Medical={Ambulance}. Removing the ambulance empties Medical after assignment and requires rollback. In Prolog, a goal such as `eligible(Vehicle, accident_01)` can unify with the available, equipped `rescue_02`; the recursive road predicate establishes reachability. Forward chaining begins with facts and fires applicable rules. Backward chaining starts at the dispatch-candidate conclusion and seeks supporting facts and rules.

## Explain the actual flagship

- A* expands 60 nodes to find a 15-segment road route. UCS expands 125 and BFS expands 201 for the same demo inputs and initial conditions. Their equal selected route cost is a measured outcome of this particular run.
- The ambulance `medic_01` is closer to the accident, but the accident requires extrication. CSP assigns `rescue_02`. Hospital capacity and availability use simulation values.
- Road closures change graph connectivity. Closing `1674164806:5136463888:0` changes the simulated vehicle's remaining route and increases estimated time by about 31 seconds with the flagship setup. The operator resumes after reviewing the replacement.
- The motion marker updates from a Python WebSocket position interpolated on the polyline, and the hospital ETA comes from the road model. The browser advances animation from received state.
- Open the source pane on a relaxation. A* adds the current route cost to the geographical lower bound. Compare the heap and the highlighted emitting line.

## V5 questions

**What changes when switching from Islamabad to Lahore?** The active region selects a different validated graph, facilities and demonstration. Both Islamabad and Rawalpindi display different city views of the shared metro pack. Each region has its own saved scenarios, execution records and active mission.

**How do three hospital rankings differ?** Straight-line distance uses Haversine. Directed uniform-cost traversals compute minimum road length and estimated time independently. A nearby hospital can move down the time ranking because of directions, speed assumptions, or simulated closures.

**Why can I browse a city that I cannot route through?** The country map and routing graph are separately prepared. The browser can show geographical context beyond an installed graph. An intercity route requires continuous directed edges connecting both ends.

**How can I prove a number came from Python?** Pause at a recorded event, inspect the emitting source line, and compare Search Lab's recorded metrics with the route's exported JSON or the execution history. Computation time and replay time describe different processes.

## V6 explanation from the interface

**Why is a result already visible while the timeline moves?** Python has returned. The timeline replays bounded, recorded events for explanation. Pause the replay and inspect a source line to show that these are actual events.

**What happens if the inputs change mid-demonstration?** After an input edit, previous derived output is cleared. Run again to compare against the exact revised inputs. History preserves measured earlier runs independently.

**What happened to the vehicle after a road closure?** The outcome names the affected road, indicates whether the remaining route changed, and reports genuine before/after costs if a route was found. Upon completion, simulated elapsed duration and originally planned travel estimates are displayed separately.

## V7 decisions to explain

- Use a default accident or medical report to explain how Python derives capability and priority, restricts a CSP domain, and then applies one route objective to five different search results.
- Use **Why this decision?** under the hospital step to show the actual `transport_eligibility` bindings. Hospital names and road access are mapped. The capabilities and capacity shown for them are simulation values.
- Explain the difference between a road closure ahead and a closure on the vehicle's current segment. The first allows a new continuation. The second holds the same simulated position until the segment reopens.
- Use the on-site sequence to discuss why Hill Climbing and GA can finish with the same measured cost. Compare the returned order and cost, then show GA generations and fitness in Optimization.

## Final viva prompts

- **Why was A* selected when several searches tied?** Four searches returned the same 15-edge road sequence. Selection first uses the configured travel objective, then time, distance, edge count and a stable name. A separate tested edge-count example selects BFS.
- **Why do the two optimizers show the same answer?** Both returned the same valid order at 378.364857 s instead of the initial 450.738026 s. The deterministic tie-break selected the Genetic Algorithm output in this run. The trace exposes actual swaps, crossover and fitness.
- **How is conflicting dispatch prevented?** The Python service reserves the unit for an active report. In the browser, one moderate report held `medic_04` and the critical report received `medic_01`. The on-site optimizer rejects mixed-priority work.
- **What did the final emergency actually measure?** The simulated vehicle travelled 4,308.10 m and spent 408.92 simulated seconds. The reported hospital name and road geometry came from the mapped extract. Its capacity and the emergency outcome were simulated.

[Final acceptance evidence](../artifacts/acceptance/README.md)

## Multi-resource response

- **Why can one report dispatch two vehicles?** Observations add required capabilities. The forward engine derives each capability, backward chaining explains it, and the predefined Python knowledge base query independently returns its rule bindings.
- **How does a fire engine route differ?** The simulator excludes selected OSM road classes for the fire brigade. The five searches compare paths on that filtered graph, and route validation checks each selected edge against the same rule.
- **How does the simulator handle a missing engine?** The CSP reserves the largest feasible set of distinct vehicles. It reports the uncovered firefighting capability. A feasible ambulance can complete its own task while the incident remains a partial response.
- **What is protected during concurrent dispatch?** Active vehicles and the optimized sequence's assigned unit remain reserved. Independent reports can use other available vehicles. Global preemption and a priority retry queue remain outside the implementation.
- **What does a nonmedical arrival mean?** The simulated vehicle follows a mapped road route. Its fire or rescue operation is a symbolic event, while only the ambulance can enter the hospital-transport lifecycle.

## Submission discussion

Explain how the command bar counts regionally free simulated units before a report runs, then explain why the CSP may still rule out a free unit for a specific incident. In the combined case, contrast a response capability inferred from observations with a resource allocated from a constraint domain. Show the route decision, then move the playback clock without changing the vehicle clock. For replanning, compare the previous and replacement estimates at the moment the closure was reported.

[Final report and evidence](../artifacts/final-report/evidence-manifest.md)

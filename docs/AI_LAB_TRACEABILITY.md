# CSC 462 AI lab traceability

The code paths below are relative to `backend/app`. The test identifiers refer to `backend/tests/test_geography.py` unless a legacy test is named. The geospatial browser suite exercises the normal workspaces in [geospatial.spec.ts](../frontend/tests/geospatial.spec.ts). Labs 09 and 15 are examinations.

| Lab | Topic and source | Geographical demonstration | Automated correctness and evidence |
|---|---|---|---|
| 01 | Python revision · `geography/network.py`, `geography/scenario.py`, `geography/mission.py` | Scenario validation, coordinate tuples, dataclasses, graph construction, and simulated GPS | `test_geographic_extract_preserves_actual_directed_geometry_and_hospitals`; `test_api_rejects_bad_coordinates_segments_prolog_and_socket_origins`; **Scenario Builder** |
| 02 | Python collections · `algorithms/common.py`, `bfs.py`, `dfs.py`, `ucs.py` | Adjacency dicts, parent dicts, sets, FIFO deque, branch stack, and heap | `test_bfs_dfs_ids_have_distinct_real_road_expansions`; trace snapshots and named frontiers in **Search Lab** |
| 03 | BFS · `algorithms/bfs.py` | Expand neighbouring road intersections by layer to minimize edges | `test_bfs_dfs_ids_have_distinct_real_road_expansions`; 15-edge route, see **Compare** |
| 04 | DFS · `algorithms/dfs.py` | Follow a branch and pop it when exhausted | Same geographical search test; 59-edge route and recorded backtrack in **Search Lab** |
| 05 | IDS · `algorithms/ids.py` | Increase depth limits and display cutoffs on actual roads | Same geographical search test; depth 1 gives a limit and depth 16 finds the 15-edge route |
| 06 | UCS · `algorithms/ucs.py` | Prioritize cumulative distance, time, or hazard cost | `test_astar_matches_ucs_and_uses_exact_geo_edges` under all three objectives; **Compare** |
| 07 | A* · `algorithms/astar.py`, `geography/network.py` | Haversine lower bound and actual g, h, f on the Pakistan road graph | Same three-objective comparison and numerically checked f; **Search Lab** source pane |
| 08 | Hill Climbing · `algorithms/hill_climbing.py`, `geography/scenario.py` | Swap visits on a directed pairwise cost matrix and show original and improved routes | `test_hill_and_ga_report_measured_directed_route_costs`; **Optimization** |
| 10 | Genetic Algorithm · `algorithms/genetic_algorithm.py` | Incident permutation, fitness, tournament, crossover, mutation, populations, and elitism | Same optimization test checks fitness and operators; **Optimization**, seed 42 |
| 11 | CSP · `algorithms/csp.py`, `geography/scenario.py` | MRV, forward checking, rejection, domains, per-unit capacity and geographical constraints | `test_csp_prolog_and_python_expert_system_use_actual_scenario`; archived `test_csp_uses_forward_checking_and_backtracking` exercises rollback |
| 12 | Introduction to Prolog · `knowledge_base/facts.pl`, `runner.pl` | The Python knowledge base binds an available, equipped rescue vehicle to a simulated incident | Same CSP and reasoning test; **Reasoning** shows facts and actual bindings |
| 13 | Complex knowledge base · `knowledge_base/rules.pl`, `runner.pl` | Directed traversal, recursive reference rules, and multiple solutions | Same CSP and reasoning test checks multiple reachable entity pairs; **Reasoning → recursive reachability** |
| 14 | Expert systems · `expert_system/`, `knowledge_base/expert.pl` | Working memory, applicable rules, inference trace, resource recommendation, and backward proof | Same CSP and reasoning test checks a derived dispatch candidate and a proved goal; **Reasoning → forward/backward** |

The simulation exhibits an intelligent agent's perceive–plan–act cycle through closure input, Python road planning, and authoritative simulated motion. Prolog relations and unification illustrate a fragment of first-order logic. Rules remain educational. The flagship allocation exercises constraint rejection and succeeds without rollback. Use the archived deterministic CSP Backtracking scenario for a verified multi-backtrack example.

## V5 presentation and outputs

| Lab | Input and live inspection | Final output and evidence |
|---|---|---|
| 01 | Select a city and show typed bounds, road IDs, snapping, and simulated fields in `geography/network.py` and `scenario.py`. | Pack status and snap distance. See `test_real_city_pack_routes_and_allocates`. |
| 02 | Examine adjacency, parent maps, visited sets, FIFO deque, stack, and priority heap on source-linked frames. | Compare frontier size and unique visits in Search Lab. |
| 03 | Same Park Road endpoints, inspect discover and FIFO steps. | The minimum-edge route and measured expansion count. |
| 04 | Replay the branch stack and backtrack frames. | First found route, maximum stack and depth, and measured execution time. |
| 05 | Enter a shallow maximum and then a sufficient one. Inspect cutoffs. | Actual iteration table, repeated expansions, and depth-limit result. |
| 06 | Inspect cumulative road cost, rejected improvements and the heap. | Minimum objective cost under nonnegative weights. See `test_traffic_changes_measured_cost_and_respects_heuristic`. |
| 07 | Inspect Haversine g, h, f and candidate road choices. | Compare objective cost against UCS for the same endpoints and traffic settings. |
| 08 | Show candidate swaps and recorded cost changes. | Initial and best visit order, actual improvement and local termination. |
| 10 | Replay parent choice, crossover, mutation, fitness and survivor events. | Actual bounded generations and per-generation best, average and worst fitness. |
| 11 | Inspect candidate domains, equipment rejection, attempts, and rollback. | Satisfiability, assigned and unassigned incidents, and measured counters. |
| 12 | Use the allowlisted eligibility query and open the source. | The Python knowledge base returns actual bindings or zero solutions. |
| 13 | Run recursive reachability and inspect the scoped road facts. | Returned geographical entity relationships derived by the Python knowledge base. |
| 14 | Inspect initial facts and fired rules, then switch to backward chaining. | Derived conclusions or a proof tree with supporting facts and unresolved branches. |

The V5 browser execution tests use the real local API and the [benchmarks](../artifacts/v5/measurements.json) record exact routes, measured search work, and dataset loading. Both the simulation and the guided explanation preserve the perceive–plan–act loop and make simulation status explicit.

## V6 output audit

V6 records the final output for all five search algorithms, both optimizers, allocation, Prolog, and forward and backward chaining. Search traces and emitting sources demonstrate Python collections and control flow. The V6 Chrome result test compares visible metrics with the HTTP response, verifies that replay preserves the result, and verifies that changing inputs clears the earlier computation. [V6 evidence index](../artifacts/v6/README.md) · [Functional audit and remaining gaps](FUNCTIONAL_AUDIT.md)

| Topic | Entry points to show | Evidence and scope |
| --- | --- | --- |
| Python revision and collections | `Mission.tick`, `bfs`, `dfs`, `ucs` and `astar` | Follow loops and dataclass fields, then match the deque, stack and heap to a recorded expansion. |
| Search and optimization | `bfs`, `dfs`, `ids`, `depth_limited`, `ucs`, `astar`, `hill_climbing`, `genetic_algorithm`, `order_crossover` and `swap_mutation` | Replay the fixed Park Road lesson and the seed-42 optimizer. The browser results and Python checks cover the outputs and recorded operators. |
| CSP | `solve_csp` and `assign_domains` | View geographical resource rejection and assignment. Use the archived classroom case to demonstrate rollback. |
| First-order logic and inference | `eligible/2`, `suitable_vehicle/2`, `reachable/2` and `recommendation/4` | Show variables binding to actual returned constants and derive a multi-edge connection recursively. The application exposes a fixed set of predicates. |
| Expert systems | `forward_chaining`, `backward_chaining` and `recommendation/4` | Compare the fired-rule sequence and the proof tree for fixed policy facts, then run the Python KB recommendations query. |
| Intelligent agent | `Mission.close`, `Mission.plan` and `Mission.tick` | Close the demonstrated road, inspect the changed plan, then watch the responder move in the simulated environment. The offline city audit covers actual local roads in all ten installed cities. |

## V7 dispatch and lab participation

Use the [autonomous demonstration](DEMONSTRATION_GUIDE.md) for the integrated workflow and the existing lab presets for isolated study.

| Topic | Autonomous use and inspection |
| --- | --- |
| Python revision and collections | Inspect `EmergencyReport`, directed edge validation, structured events and the case-indexed route and CSP dictionaries. |
| BFS, DFS, IDS, UCS and A* | Inspect actual response and transport tables for one endpoint pair. Open Search Lab to step through queues, branch stacks, depth iterations, heaps and A* scores. |
| Hill Climbing and Genetic Algorithm | Run optimized on-site visits for equal-priority work. Compare the selected sequence and cost, then use Optimization to inspect swaps, crossover, mutation, survival and fitness. |
| CSP | Compare the eligible responder domain and actual rejection reasons with the chosen unit. Use Allocation for assignment propagation and the archived rollback case. |
| Introduction to Prolog and first-order logic | Inspect returned incident and hospital bindings from `transport_eligibility` and open `eligible_transport/2`. |
| Complex knowledge base and logical inference | Run recursive `reachable/2` in Reasoning. The autonomous hospital predicate consumes directed-access witnesses from Python. |
| Expert systems and explainable decisions | Expand the decision timeline to compare input facts, forward conclusions and a backward proof. |
| Intelligent agents | Compare resource, hospital and route decisions, then observe simulated monitoring and rerouting. |

The individual response uses five searches for comparison, CSP for assignment, and the Python knowledge base for transport eligibility. Route-order optimization runs for compatible on-site sequences.

## Final acceptance runs

These historical runs used SWI-Prolog. Current execution uses [the Python engine](../backend/app/knowledge_base/engine.py) and retains the Prolog files as reference material.

The rows below were matched against the final Chrome runs and the Python regression suite. The local Park Road graph provides the search, optimization and reasoning inputs. Python source buttons expose the implementation, and exported HTTP results preserve the actual inputs, intermediate traces and final outputs. [Exact request and response evidence](../artifacts/acceptance/laboratory/laboratory-results.json.gz) · [Readable final measurements](../artifacts/acceptance/laboratory/measurements.json)

| Topic | Implementation and use | Input exercised and final evidence |
| --- | --- | --- |
| Python revision | `geography/network.py::Dataset.snap`, `geography/mission.py::Mission.tick`, and `EmergencyReport` in `agents/emergency_orchestrator.py` apply typed coordinates, validation, loops and state changes. | Report the supplied Park Road coordinate pair. Chrome returned a snapped incident, mapped path, changing coordinates and a completed simulation. |
| Python collections | `bfs`, `dfs`, `ucs` and `algorithms/common.py::SearchRun.expand` demonstrate a deque, stack, heap and visited set. | The same start and goal yielded distinct replay patterns. The archived Chrome replay checked the active queue or stack and highlighted source. |
| BFS | `algorithms/bfs.py::bfs` explores by breadth. | Park Road returned 15 edges and 201 expansions. Chrome matched the final measures to Python and inspected the source. |
| DFS | `algorithms/dfs.py::dfs` explores with a stack and backtracking. | The same road pair returned 59 edges and 396 expansions. The archived Chrome test checked backtracking. |
| IDS | `algorithms/ids.py::ids` and `depth_limited` repeat bounded depth searches. | Park Road returned 15 edges with 1,778 cumulative expansions. Depth 1 returned a visible cutoff without a route. |
| UCS | `algorithms/ucs.py::ucs` expands by accumulated cost. | The estimated-time objective returned 194.40 s, with 125 expansions. The source and heap were inspected. |
| A* | `algorithms/astar.py::astar` combines path cost and the heuristic. | The same estimated-time optimum was 194.40 s, with 60 expansions. Chrome opened the actual A* source. The Python regression compares UCS and A* costs. |
| Hill Climbing | `algorithms/hill_climbing.py::hill_climbing` scores local pair swaps on the road-cost matrix. | The Park Road three-stop example improved from 450.738026 s to 378.364857 s. Chrome captured candidate events and the before-and-after panel. |
| Genetic Algorithm | `algorithms/genetic_algorithm.py::genetic_algorithm`, `order_crossover` and `swap_mutation` evolve permutations with selection and survival. | Seed 42 returned the same 378.364857 s cost. Chrome verified crossover in the exported trace and displayed both optimization methods in the sequence. |
| CSP | `algorithms/csp.py::assign_domains` and `geography/scenario.py::allocate` assign compatible resources with forward checking. | The Park Road result assigned `rescue_02`, `medic_01` and `engine_03` to the three incidents. Chrome observed rejected candidates. The archived rollback fixture exercises backtracking. |
| Introduction to Prolog | `knowledge_base/rules.pl::eligible/2` and `prolog_bridge.py::execute` query SWI-Prolog. | The eligibility query returned one binding for the primary incident and a compatible simulated rescue unit. Chrome inspected the bridge. |
| Complex Knowledge Base | `knowledge_base/rules.pl::reachable/2` uses tabled recursion over the directed road facts. | The recursive reachability query returned 12 bindings for the preset. The archived Chrome test inspected the recursive predicates. |
| Expert Systems | `knowledge_base/expert.pl::recommendation/4`, `forward_chaining` and `backward_chaining` derive recommendations and proofs. | SWI-Prolog returned one recommendation. Forward chaining derived a dispatch candidate and backward chaining proved it. Chrome showed both results and opened their source. |
| Intelligent agents | `AutonomousMission.disrupt` and `Mission.tick` link perception, route planning, and movement. | The recorded closure produced a new route and continued to hospital arrival. |
| First-order logic | `eligible_transport/2`, `eligible/2` and `reachable/2` use relations and bound variables. | Eligibility, transport bindings and recursive reachability show substitutions over a predefined predicate set. |
| Forward chaining | `expert_system/forward_chaining.py::forward_chaining` applies policy rules to input facts. | The Park Road preset yielded a dispatch-candidate conclusion and an execution trace. |
| Backward chaining | `expert_system/backward_chaining.py::backward_chaining` resolves premises for the requested goal. | The dispatch-candidate goal was proved. Chrome opened **Why this decision?** and the actual function. |

## Multi-resource response extension

| Lab connection | Implementation and live example |
| --- | --- |
| Python revision and collections | `EmergencyReport` validates structured caller observations. Per-vehicle maps and reservation sets identify simultaneous assignments and keep geographically derived travel values separate. |
| BFS, DFS, IDS, UCS and A* | `AutonomousMission.evaluate` runs the original searches. Compare the ambulance and fire brigade tabs for the same incident. Their start locations and simulated road constraints can differ. |
| CSP | `dispatch_policy.allocate_resources` builds the domains. `assign_domains(..., exclusive=True)` performs forward checking and enforces a unique vehicle for each simultaneous task. The missing-engine example keeps only the feasible medical task. |
| Prolog, FOL and expert systems | `inferred_response/2` binds capabilities to satisfied configured premises. Python forward chaining derives the response set and backward chaining produces a proof per capability. The configured rules are available in `agents/response_rules.py`. |
| Intelligent agent | A corridor closure exercises perception, constrained replanning and continued vehicle movement. The timeline and export identify which vehicle was affected. |
| Hill Climbing and Genetic Algorithm | Compatible on-site visit optimization remains distinct from allocating multiple vehicles to one emergency. The accepted laboratory and sequence demonstrations still show both optimizers. |

[Multi-emergency Chrome recording and exported evidence](../artifacts/multi-response/README.md)

## Search concepts in Autonomous

| CSC 462 search topic | Genuine runtime event and visible output |
| --- | --- |
| BFS | FIFO removal at `expand_node` and enqueue at `discover`. The record carries search level, parent and queue sample. The final row reports the minimum edge-count search result and the actual estimated travel time of that route. |
| DFS | Branch-stack expansion and pop at `backtrack`. The expanded node carries parent and depth. The map shows the recorded branches and the final geographical route when found. |
| IDS | `iteration` starts a fresh depth-limited pass. `cutoff` and `backtrack` explain where that pass stops. The result retains per-pass limits and expansion counts. |
| UCS | The priority queue expands by cumulative `g`. A `relax` records the new cost and previous candidate cost. A rejection preserves the reason. |
| A* | The priority queue orders by `f = g + h`. Each recorded expansion or candidate evaluation displays the actual accumulated cost, geographical lower bound and priority. |
| Comparing searches | All five rows for one responder share endpoints, constraints and road conditions. Compare route costs and estimated vehicle travel time separately from computation time. The selected route identifies its objective, ties and road sequence. |

The autonomous view uses the existing Python search files. Opening the source links the selected event to its recorded line. [Chrome proof and exported traces](../artifacts/live-exploration/README.md)

## CSC262 final submission

The academic submission identifies the course as **Artificial Intelligence (CSC262)** for Fall 2026. The inherited lab numbering above is retained as topic traceability. The final submission’s Chapter 12 covers the thirteen instructional topics and cross-references the final screenshots and exported execution measures.

[Submission evidence](../artifacts/final-report/evidence-manifest.md)

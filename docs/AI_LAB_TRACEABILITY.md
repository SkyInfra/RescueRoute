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
| 12 | Introduction to Prolog · `knowledge_base/facts.pl`, `runner.pl` | SWI-Prolog binds an available, equipped rescue vehicle to a simulated incident | Same CSP and Prolog test; **Reasoning** shows facts and actual bindings |
| 13 | Complex knowledge base · `knowledge_base/rules.pl`, `runner.pl` | Tabled directed reachability, recursive inference, and multiple solutions | Same CSP and Prolog test checks multiple reachable entity pairs; **Reasoning → recursive reachability** |
| 14 | Expert systems · `expert_system/`, `knowledge_base/expert.pl` | Working memory, applicable rules, inference trace, resource recommendation, and backward proof | Same CSP and Prolog test checks a derived dispatch candidate and a proved goal; **Reasoning → forward/backward** |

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
| 12 | Use the allowlisted eligibility query and open the source. | SWI-Prolog returns actual bindings or zero solutions. |
| 13 | Run recursive reachability and inspect the scoped road facts. | Returned geographical entity relationships derived by SWI-Prolog. |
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
| Expert systems | `forward_chaining`, `backward_chaining` and `recommendation/4` | Compare the fired-rule sequence and the proof tree for fixed policy facts, then run the SWI-Prolog recommendation query. |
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

The individual response uses five searches for comparison, CSP for assignment, and SWI-Prolog for transport eligibility. Route-order optimization runs for compatible on-site sequences.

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

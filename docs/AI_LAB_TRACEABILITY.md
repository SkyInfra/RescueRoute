# AI lab traceability

Source paths are relative to `backend/app`. Evidence identifiers refer to functions in `backend/tests`. The final Chrome audit exercises the corresponding screens and records the control, result, and screenshot in [Completion Audit](COMPLETION_AUDIT.md).

| Lab | Topic | Concept and source | Function or class | Screen | Scenario | Evidence and status |
|---|---|---|---|---|---|---|
| 01 | Python revision | Types, loops, branching, modules, classes, validation in `models.py` and `simulation.py` | `Scenario.validate_city`, `Simulation.step` | Editor, Live | Basic Rescue | `test_api_validation_search_reports_and_scenario_storage`, verified |
| 02 | Collections | Lists, tuples, dictionaries, sets, stack, FIFO queue, heap | `SearchRun`, `bfs`, `dfs`, `ucs` | Search Laboratory | BFS Shortest Path | `test_bfs_optimum_uses_queue_and_deterministic_neighbors`, verified |
| 03 | BFS | Queue and parents in `algorithms/bfs.py` | `bfs` | Search Laboratory | BFS Shortest Path | Deterministic shortest route, named FIFO queue and line-linked Chrome trace, verified |
| 04 | DFS | Branch stack and backtracking in `algorithms/dfs.py` | `dfs` | Search Laboratory | DFS Exploration | `test_dfs_can_take_a_longer_path_and_backtrack` plus browser stack and backtrack event, verified |
| 05 | IDS | Incremental depth, cycle guard, cutoff in `algorithms/ids.py` | `ids`, `depth_limited` | Search Laboratory | IDS Depth Search | `test_ids_limits_and_shallowest_route` plus browser depth and cutoff, verified |
| 06 | UCS | Min-heap and best costs in `algorithms/ucs.py` | `ucs` | Comparison Arena | Weighted Terrain | `test_weighted_detour` and independent relaxation oracle, verified |
| 07 | A* | Manhattan cost and g/h/f in `algorithms/astar.py` | `astar`, `manhattan` | Search Laboratory | A* Heuristic Navigation | `test_weighted_cost_matches_independent_relaxation_on_seeded_maps`, verified |
| 08 | Hill Climbing | Two-position swaps in `algorithms/hill_climbing.py` | `hill_climbing` | Rescue Optimization | Hill Climbing Optimization | `test_small_optimum_against_exhaustive_reference`, verified |
| 09 | Examination | Examination | — | — | — | No separate implementation required |
| 10 | Genetic Algorithm | Tournament, order crossover, swap mutation and elitism in `algorithms/genetic_algorithm.py` | `genetic_algorithm` | Rescue Optimization | Genetic Algorithm Optimization | Permutation, reproducibility, Chrome fitness and operator events, verified |
| 11 | CSP | MRV, consistency, forward checking and backtracking in `algorithms/csp.py` | `solve_csp` | Resource Allocation | CSP Equipment Constraint, CSP Backtracking, Unsatisfiable CSP | `test_csp_uses_forward_checking_and_backtracking` plus browser rejection, empty-domain and backtrack events, verified |
| 12 | Prolog fundamentals | Facts, predicates and bindings in `knowledge_base/facts.pl` and `runner.pl` | `suitable_vehicle/2`, `rows/2` | Knowledge Base | Prolog and Expert Reasoning | `test_real_prolog_bindings_recursion_and_rejections`, verified |
| 13 | Complex knowledge base | Tabled reachability and compound eligibility in `knowledge_base/rules.pl` | `reachable/2`, `eligible/2` | Knowledge Base | Prolog and Expert Reasoning | Same real-Prolog integration test, verified |
| 14 | Expert systems | Prolog recommendations and Python implication engines in `expert_system/` and `knowledge_base/expert.pl` | `forward_chaining`, `backward_chaining`, `recommendation/4` | Expert System | Prolog and Expert Reasoning | `test_forward_and_backward_chaining_explain_and_break_cycles`, verified |
| 15 | Examination | Examination | — | — | — | No separate implementation required |

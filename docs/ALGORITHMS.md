# AI implementation reference

[Dispatch decisions](ARCHITECTURE.md) · [Measured results](BENCHMARKS.md) · [Replay guide](ALGORITHM_GUIDE.md)

A geographical search state is a road vertex, including temporary projected endpoints. An action takes one allowed directed edge. The [search adapter](../backend/app/algorithms/search.py) sends the same graph interface to all five implementations. A successful path retains edge IDs as well as vertices.

| Implementation | Family and working state | Evaluation and role | Guarantee and boundary |
| --- | --- | --- | --- |
| [BFS](../backend/app/algorithms/bfs.py) | Uninformed, FIFO deque | First discovered layer, fewest edges | Minimum hops on this finite graph. Unequal travel times can favor more hops. |
| [DFS](../backend/app/algorithms/dfs.py) | Uninformed, stack of adjacency iterators | Follow a branch, then backtrack | Finds a reachable goal given exhaustive traversal. The first path depends on neighbor order. |
| [IDS](../backend/app/algorithms/ids.py) | Uninformed, depth-limited recursion | Increase depth and prune cycles and dominated depths per pass | Shallowest solution if reached within bounds. Default depth 16 and 12,000 expansions can stop it early. |
| [UCS](../backend/app/algorithms/ucs.py) | Cost search, min-heap | Pop lowest accumulated cost | Optimal with nonnegative costs on completion. May explore many cheap alternatives. |
| [A*](../backend/app/algorithms/astar.py) | Informed, min-heap | Pop lowest estimated total, then lower heuristic and insertion order | Optimal on completion with the supported lower bound. A weak heuristic approaches UCS effort. |
| [Hill Climbing](../backend/app/algorithms/hill_climbing.py) | Local search, one permutation | Accept the best strictly improving pair swap | Can stall at a local optimum or iteration limit. |
| [Genetic Algorithm](../backend/app/algorithms/genetic_algorithm.py) | Evolutionary, population of permutations | Tournament selection by lowest cost, order crossover, swap mutation | One elite survives. Finite generations have no global guarantee. |
| [CSP](../backend/app/algorithms/csp.py) | Constraint search, domains and assignment stack | Minimum remaining values (MRV), forward checking and rollback | Searches for feasibility. A budget stop is distinct from proven infeasibility. |
| [Forward chaining](../backend/app/expert_system/forward_chaining.py) | Data-driven, working fact set | Fire rules whose premises hold | Derives consequences of configured rules only. |
| [Backward chaining](../backend/app/expert_system/backward_chaining.py) | Goal-driven, recursive proof tree | Prove the premises of a requested conclusion | A failed proof can reflect missing observations. |

## Edge costs and heuristics

UCS ranks $f(n)=g(n)$. A* ranks $f(n)=g(n)+h(n)$, where $g$ sums [edge prices](../backend/app/geography/network.py) from the origin. Both relax cheaper paths and skip stale heap entries.

For length $L$ in metres, speed $v$ in metres per second and traffic multiplier $m$, estimated time is $t=mL/v$. Distance uses $L$, time uses $t$, and hazard-adjusted time adds the edge's share of a nonnegative corridor penalty. A closed or prohibited edge is excluded.

Let $d$ be Haversine distance to the goal. The distance heuristic is $sd$ and the time and hazard heuristics use $sd/(130/3.6)$. Normally $s=1$. A [split road view](../backend/app/geography/road_snap.py) can reduce the scale using the minimum ratio of split length to endpoint distance. The speed ceiling, triangle inequality and nonnegative delays keep the estimate conservative.

Autonomous comparisons request compact traces with a 96-event trace budget plus selected milestones and a default 0.65-second budget per search. Laboratory search defaults to 750 trace events. A replay ending does not imply that the solver stopped at that event. [Counters and trace capture](../backend/app/algorithms/common.py) are separate.

## Visit order

[Geographical optimization](../backend/app/geography/scenario.py) precomputes directed A* costs between the first unit and incident stops and between stops. For permutation $\pi$ starting at depot $\pi_0$, the open tour costs $C=\sum_{i=1}^{k}c(\pi_{i-1},\pi_i)$. There is no return leg. Missing required pairs produce `unreachable_pair`.

The Genetic Algorithm records fitness $F=1/(1+C)$. Lower cost is equivalent to higher fitness. Parents are sampled in tournaments of up to three. Crossover preserves one parent's half-open slice and fills remaining positions in the other parent's order. Mutation exchanges two genes. The cheapest parent survives alongside the offspring. [The measured example](BENCHMARKS.md#visit-order) includes generation zero.

## Why eligibility and allocation differ

[Basic reasoning](../backend/app/knowledge_base/engine.py) matches availability, equipment, explicit type and passenger capacity where supplied, then checks directed reachability. An equipped rescue truck cannot satisfy an explicit ambulance requirement. Hospital connections answer a different question about reachable facilities. Python traverses directed roads with a visited set and caches reachable nodes per source. [Prolog clauses](../backend/app/knowledge_base/rules.pl) illustrate the corresponding relations.

In the [Allocation lab](../backend/app/geography/scenario.py), each incident is a variable and its domain holds compatible units with feasible travel and transport. The [autonomous policy](../backend/app/agents/dispatch_policy.py) also accounts for active reservations and exclusive simultaneous assignments. MRV chooses the smallest remaining domain, then priority rank and identifier. Each tentative assignment consumes resources. Filtering future domains exposes dead ends, triggering restoration and backtracking. The search budget is 8,000 assignment visits.

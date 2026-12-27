# Geographical algorithm guide

[Implementation reference, formulas and code links](ALGORITHMS.md) · [Benchmark results](BENCHMARKS.md)

The same Python algorithms support the geographical app and archived teaching lab through an environment adapter. On the geographical graph, a search state is a road intersection. A transition selects a directed road segment and its geometry. Stored parent vertices and incoming edge IDs reconstruct the exact path, including a choice between parallel edges.

| Algorithm | Frontier and guarantee | What to inspect |
|---|---|---|
| BFS | FIFO deque. The first solution minimizes traversed graph edges. | `discover`, depth, and the FIFO queue. Expanded roads spread outward by layer. |
| DFS | Explicit stack of suspended adjacency iterators. Explores the current branch, backtracking as necessary. | `expand_node`, `backtrack`, and the branch stack. The first found route may be expensive. |
| IDS | Repeated depth-limited DFS with path-cycle checks, a configurable depth, and a 12,000-expansion budget. | `iteration`, `cutoff`, current depth, and the depth limit. A cutoff signals another pass could find a goal. |
| UCS | Min-heap ranked by cumulative `g`. Nonnegative arc costs guarantee optimal cost. | A relaxation records improved `g`. Stale heap entries are skipped at pop time. |
| A* | Min-heap ranked by `f = g + h`. The geographical heuristic is consistent under the supported cost model. | Source and recorded `g`, `h`, `f`, current and next vertices, and exact directed edge IDs. |

On the original graph, distance search uses direct Haversine distance in metres for `h`. Projected endpoints may reduce this estimate using the [split-edge scale](ALGORITHMS.md#edge-costs-and-heuristics). For time and hazard-adjusted time, it is that distance divided by 130 km/h in metres per second. Edge geometry length has the straight-line arc distance as a lower bound. All modeled speeds are at most 130 km/h and hazard penalties are nonnegative. The triangle inequality then gives consistency for both objectives. Tests compare A* and UCS on fixed geographical queries for all objectives.

The browser receives the first 750 search events and a complete result. Its replay timeline is separate from Python computation. Each expandable queue or stack snapshot contains up to 40 entries. Comparison's expanded roads count is distinct incoming road edges on expanded nodes. IDS can expand a node more than once across depth passes.

## Optimization

A candidate is a permutation of incident IDs. The first unit is the depot. Candidate cost sums the cached directed best leg costs from the depot through all visits. There is no return leg. An unreachable required leg triggers a separate result listing affected pairs. Hill Climbing evaluates pairwise swaps and accepts the lowest-cost improvement until reaching a local optimum or the iteration cap. The GA uses seeded tournaments, order crossover, swap mutation, and one preserved elite. Each chromosome's fitness is `1 / (1 + cost)`. The recorded optimization replay contains up to 500 events.

## Allocation and reasoning

CSP variables are incidents. Domains contain available, compatible units with feasible directed roads. Allocation accounts for mission-time budget and simulated hospital capacity. The solver selects the smallest domain, checks future choices, and restores consumed resources when backtracking.

The Python knowledge base matches fixed predicates against request-local facts. Eligibility checks availability, equipment, explicit vehicle type, passenger capacity and directed access. CSP adds mission budgets, hospital constraints and competition for resources. Python forward chaining records rule firings and derived facts. Backward chaining records rule attempts and the selected proof tree.

## Regional graphs and outputs in V5

The geographical modes share exact directed edges within the chosen routing region. The browser shows a persistent result with the actual outcome, metrics, and applicable conditions. Intercity operation between Islamabad and Rawalpindi uses continuous data. IDS remains bounded at 12,000 expansions and can report a limit on a long city route. Use Park Road for a successful shallow-depth classroom example.

Moderate congestion multiplies segment travel time by 1.5, heavy congestion by 2.5, and construction by 3. Hazard adjustment adds a nonnegative simulated penalty. Closures remove a corridor's matching mapped directions. Haversine divided by the maximum modeled speed remains a lower bound under these penalties and multipliers. Hospital discovery settles hospital destinations in directed uniform-cost traversals and compares road distance and estimated time independently.

For large regions, the fixed entity queries use open path witnesses from the installed graph. Python supplies the relevant exact road arcs. Python computes directed reachability and returns variable bindings. The Prolog files illustrate the equivalent recursive rules. The panel identifies the witness scope. It makes no claim to run arbitrary Prolog over all city streets.

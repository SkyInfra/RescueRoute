# Algorithm guide

`V` counts passable cells, `E` counts legal directed moves, `b` is branching factor, `d` is depth, and `n` counts victims. Complexity excludes stored UI traces unless specified. Entry costs belong to destination cells.

## Breadth-first search

[BFS source](../backend/app/algorithms/bfs.py). A FIFO `deque` advances in distance layers. A dictionary tracks how each discovered node was reached and prevents repeat discovery.

```text
enqueue start and mark its parent
while queue has nodes
    dequeue the next node
    if it is the goal, follow parents to reconstruct the path
    enqueue every undiscovered neighbor and record its parent
return unreachable
```

Use **BFS Shortest Path**. In **Weighted Terrain**, BFS finds six moves costing 41. BFS guarantees minimum movement count. It ignores weighted terrain when choosing a route. Time and auxiliary space are O(V+E) and O(V).

## Depth-first search

[DFS source](../backend/app/algorithms/dfs.py). A branch stack holds nodes and their suspended neighbor iterators. Parents also mark visited locations.

```text
push the start and its neighbor iterator
while the stack is nonempty
    examine the top node
    return the parent chain if it is the goal
    pop when its neighbors are exhausted
    otherwise push a previously undiscovered neighbor
```

In **DFS Exploration**, DFS explores a longer route than BFS and generates backtracking events. It needs O(V) auxiliary memory and O(V+E) time. The first route found may be longer than other possible routes.

## Iterative deepening

[IDS source](../backend/app/algorithms/ids.py). Repeated depth-limited DFS combines a shallowest-solution objective with a short active branch.

```text
for depth limit from zero through configured maximum
    begin DFS from the start
    prevent repeats within the active path
    return if goal is found
    report failure if the graph was exhausted without cutoffs
    stop if the expansion budget is reached
```

**IDS Depth Search** first succeeds at depth 4. A cutoff means the iteration may have left branches unexplored. Worst-case time is O(bᵈ). The DFS call stack is O(d), and RescueRoute additionally retains unique visits for metrics. Repeated work grows quickly on dense maps.

## Uniform-cost search

[UCS source](../backend/app/algorithms/ucs.py). A heap prioritizes accumulated cost `g`. Dictionaries store the best cost and parent for each reached cell.

```text
push start at cost zero
while heap is nonempty
    pop lowest cumulative cost
    skip stale entries
    return if the popped node is the goal
    relax each neighbor using its entry cost
```

The longer detour in **Weighted Terrain** costs 8. With positive costs, popping the goal guarantees a minimum-cost path. Uniform exploration can expand distant alternatives. With a binary heap and duplicated stale entries the worst-case time is O((V+E) log E) and storage O(V+E).

## A* search

[A* source](../backend/app/algorithms/astar.py). A* uses the same relaxation as UCS and prioritizes `f = g + h`, with an additional tie-break on lower `h`.

```text
estimate h as Manhattan distance times minimum entry cost
push start with priority g + h
pop the best item and ignore stale entries
relax reachable neighbors and recompute g, h, and f
return the path when the goal is popped
```

Each move changes Manhattan distance by at most one and costs at least the multiplier. Therefore the heuristic is consistent and never overestimates. In **Weighted Terrain**, A* and UCS return cost 8. Worst-case heap time and space match UCS. Weak heuristics can reduce the benefit.

## Hill Climbing

[Hill Climbing source](../backend/app/algorithms/hill_climbing.py). The objective is the sum of cached directed search costs from the first vehicle to each successive victim. There is no return leg.

```text
begin with the scenario's victim order
score every pairwise swap
accept the lowest-cost strict improvement
repeat until no swap improves the order or the iteration limit is met
```

Use **Hill Climbing Optimization** to see accepted swaps and rejected candidates. Evaluating O(n²) swaps with an O(n) objective takes O(iterations × n³) after route preparation. The leg matrix has O(n²) entries and additionally stores their paths. A plateau or local minimum can stop progress.

## Genetic Algorithm

[Genetic Algorithm source](../backend/app/algorithms/genetic_algorithm.py). Chromosomes are victim permutations. Fitness `1/(1+cost)` increases as the same route objective decreases.

```text
seed the population with the original order and random permutations
for each generation
    measure the population and keep the elite
    sample tournament parents
    copy a segment and fill the remaining genes in the other parent's order
    optionally swap two positions
    replace the old population with survivors
```

**Genetic Algorithm Optimization** supports changing population size, generation count, seed, and operator rates. For population P and generation count G the current order crossover makes the simple upper bound O(G × P × (n² + n log P)); a population stores O(Pn) genes. The elite retains the best result to date. Outcomes depend on search budget, scenario and seed.

## Constraint satisfaction

[CSP source](../backend/app/algorithms/csp.py). Variables are victims and domains contain eligible vehicles. The solver filters equipment, availability, vehicle type, accessibility and mission cost before searching.

```text
build vehicle domains from static compatibility and costs
select the remaining victim with the smallest feasible domain
tentatively assign one unit and debit capacity, fuel, and hospital beds
recompute remaining legal choices
if a branch empties its domain, undo the assignment and try another
```

**CSP Equipment Constraint** rejects the closest unit and selects the eligible fire truck. With n variables and maximum domain m, worst-case search is exponential in n, O(mⁿ) states before accounting for each state's checks. The current implementation keeps filtered domains in recursion, so worst-case search-stack storage is O(n²m). Exhausting the bounded budget returns a distinct status.

## SWI-Prolog and chaining

[Prolog rules](../backend/app/knowledge_base/rules.pl) use unification to bind a vehicle and victim. Backtracking enumerates bindings. `reachable/2` uses tabled recursion over road facts so cycles terminate. Eligibility combines reachability with suitable equipment and availability. The complexity depends on the number of reached cell pairs and query bindings. The subprocess enforces a time limit.

[Forward chaining](../backend/app/expert_system/forward_chaining.py) repeatedly scans rules and adds a new conclusion when every premise is known. Its fixed point ends inference. For R rules and F distinct conclusions it makes at most F+1 passes, with work per pass determined by the premise sets. It exposes fired rules and derived facts.

[Backward chaining](../backend/app/expert_system/backward_chaining.py) starts from a goal. Known facts close branches, candidate rules introduce subgoals, and active branches detect cycles. The work can be exponential in branching depth. Depth and event budgets bound proof construction. Use `victim_01:prioritize` to show two linked implications.

# Small examples for the viva

Use zero-based `(x,y)` coordinates. `City.neighbors` examines east, south, west, and north in that order. Entering a cell incurs that cell’s cost.

## Search by hand

- **BFS Shortest Path.** Start `(1,5)`, goal `(7,5)`, obstacle `(4,5)`. From `(1,5)`, the FIFO queue receives `(2,5)`, `(1,6)`, `(0,5)`, then `(1,4)`. With cost 1 per step, going around the obstacle gives eight moves and cost 8. One calculated path is `(1,5) → (2,5) → (3,5) → (3,6) → (4,6) → (5,6) → (6,6) → (7,6) → (7,5)`.
- **DFS Exploration.** From `(1,5)`, follow east to `(2,5)`, then south to `(2,6)`, west to `(1,6)`, and west to `(0,6)`. Pop cells on the dead-end branch. The final result has 12 moves, while BFS on the same preset can reach the goal in 10.
- **IDS Depth Search.** Start `(1,1)`, goal `(4,2)`. Manhattan distance is 4. At limits 0 through 3, the branches cut off before reaching the goal. The first successful pass reaches `(4,2)` in four moves. Explain why the active path used for cycle checks resets for every pass.
- **Weighted Terrain.** Five hazardous cells at `(2,5)` through `(6,5)` cost 8 each. BFS's direct route costs `5 × 8 + 1 = 41`. A detour along row 6 takes eight steps at cost 1 each. After expanding the start, UCS compares `g=8` for `(2,5)` with `g=1` for `(1,6)`. A* compares `f=8+5=13` with `f=1+7=8`. Both weighted searches choose a cost-8 route.
- **Manual road closure.** In **Basic Rescue**, step once to move from `(1,5)` to `(2,5)`. Add a blockage at `(3,5)` and step again. The new search starts at the unit’s actual position and avoids `(3,5)`. Use **Inspect latest route** to show the recalculated search.

## Optimization by hand

- **Hill Climbing.** Put a unit at `x=0` and victims A, B, C at `x=1,2,3` on a unit-cost corridor. Starting order C, A, B costs `3+2+1=6`. Swapping C and B gives B, A, C and cost `2+1+2=5`. Swapping C and A in the original order gives A, C, B and cost `1+2+1=4`. Steepest descent compares all swaps before choosing one. Swapping the last two genes next yields A, B, C at cost 3.
- **Genetic Algorithm.** For parents `[A,B,C,D]` and `[D,C,B,A]`, copy indices 1 and 2 of the first parent. Read unused genes from the second parent to fill the two holes, giving `[D,B,C,A]`. Swapping indices 0 and 3 gives `[A,B,C,D]`. If a route costs 84, the displayed fitness is `1/(1+84) ≈ 0.011765`. With the guide’s seed-42 settings, the best population cost is 84 at generation 0 and 70 at generations 1 and 2.

## Constraints and inference by hand

- **CSP Backtracking.** Domains are `a={first,second}`, `b={first,third}`, and `c={first,third}`. Each unit has capacity 1. The solver picks `a` on a domain-size tie and tries the cheaper `first`. After forward checking, both `b` and `c` need `third`, so that branch reaches an empty domain. The valid result is `a=second,b=first,c=third`. The trace records two backtracks.
- **Prolog unification and recursion.** With `road(a,b)` and `road(b,c)`, the direct clause derives `reachable(a,b)`. Substituting `A=a, B=b, C=c` into the recursive clause derives `reachable(a,c)`. The **Python KB · recursive reachability** query evaluates the same relation by directed traversal. A query for eligibility binds `Vehicle=unit_02` and `Victim=victim_01` through position, equipment, availability, and reachability facts.
- **Expert inference.** Forward chaining starts with the known `victim_01:critical` fact and derives `victim_01:high_priority` using the critical priority rule. Backward chaining starts at the latter goal and proves its premise from the known fact. The Python knowledge base independently reports priority 1 for a critical victim in the demonstration scenario.

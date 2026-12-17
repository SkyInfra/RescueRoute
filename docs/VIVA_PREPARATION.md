# Viva preparation

### How does Python represent the city?

`Scenario` validates input using Pydantic. `City` copies it into a row-major list of lists. A point is a tuple because it can be a dictionary key or a set member. `neighbors` yields legal cardinal moves and `cost` reads the destination terrain. Under invalid inputs Pydantic or explicit value checks raise controlled errors.

### Where are the collection types used?

Grid rows and routes use lists. Coordinates and GA chromosomes use tuples. Dictionaries store parents, costs, assignments, and fact metadata. Sets record visited nodes and detect recursive cycles. BFS uses `collections.deque`. DFS keeps a list as a stack. UCS and A* use `heapq`.

### What is the state space?

A state in route planning is a traversable cell. The initial state comes from a vehicle or the lab’s Start coordinate. The goal is a victim or hospital cell. A legal movement changes one coordinate by one. The planner reconstructs the path by following parent links backwards.

### Why does BFS find a minimum-move path?

The FIFO queue visits cells by increasing depth. The first time BFS discovers a cell, the parent chain has minimum length. The first path to a goal may still cross expensive terrain.

### Why can DFS find a longer path?

DFS pursues the currently selected branch until it reaches the goal or needs to backtrack. It visits neighbors in a deterministic order. It does not test other branches for a shorter route after finding a goal.

### What is the difference between an IDS cutoff and failure?

A cutoff says the allowed depth prevented further exploration. Failure means that no allowed branch remains. IDS starts with depth zero, increases one at a time and stops at its configured depth or expansion budget.

### What is UCS's correctness condition?

Positive edge costs make the smallest popped cumulative cost final. Updated entries are pushed onto the heap. When an older entry is popped, the algorithm compares its cost with the best-known cost and skips it if stale.

### Why is the A* heuristic admissible?

Four-directional movement needs at least the Manhattan number of steps. Each step costs at least the minimum supported movement cost. Their product lower-bounds path cost and satisfies consistency on every supported edge.

### What is the local minimum in Hill Climbing?

A sequence reaches a local minimum when every two-position swap has equal or higher cost. More than one coordinated change could still improve it. RescueRoute accepts strict improvements and records the cost history.

### How does the Genetic Algorithm avoid duplicate victims?

Each parent is a permutation. Order crossover copies one contiguous segment, then takes remaining genes from the other parent while excluding genes already in the segment. Mutation swaps two positions. Tournament selection chooses a low-cost candidate, and elitism copies the best chromosome to the next generation.

### What does the optimizer actually minimize?

It minimizes the sum of directed traversable leg costs from the first vehicle through the permutation of victims. It uses the identical objective for both methods. Hospital delivery belongs to the separate simulation, and the objective has no final return leg.

### What makes the allocation algorithm a CSP?

Each victim is a variable and its domain lists compatible units. Consistency enforces fuel, capacity, mission cost and hospital bed limits. MRV picks the smallest domain, forward checking removes invalid future choices, and backtracking restores resources after a failed attempt.

### What does unification do in Prolog?

It matches terms by binding variables. For example, `eligible(Vehicle, victim_01)` binds the first argument when facts and recursive rules satisfy the relationship. On backtracking SWI-Prolog returns other solutions. Ground facts and implications illustrate a subset of first-order logic.

### What is the difference between forward and backward chaining?

Forward chaining starts from facts and derives all reachable conclusions until no new facts appear. Backward chaining starts with a goal and recursively proves the premises of rules that could establish it. The active-goal set detects cycles.

### How is the expert recommendation explained?

The Prolog recommendation reports priority and vehicle eligibility or an unresolved route. The Python engines expose initial facts, fired implications, derived conclusions, and the proof tree. The severity categories are simplified educational examples.

### How do the five agent roles cooperate?

The incident monitor updates terrain, dispatch combines Prolog priorities and CSP assignments, and vehicle agents perceive targets and follow Python routes. The optimization agent proposes victim visitation orders, and the reasoning agent builds working memory and runs inference. Every vehicle moves at most one adjacent cell per tick.

### What prevents collisions?

A vehicle inspects currently occupied cells before moving. It waits when its next cell is occupied and tries an alternate route after short contention. The simulation caps waiting when no detour is possible. This is a local reservation policy.

### How does the browser receive results?

REST initiates typed requests and returns structured results. A same-origin WebSocket delivers state changes and sampled search events. React displays the results and PixiJS positions the map objects. Python is the authoritative state owner.

### How can I show the implementation during the viva?

Open Search Laboratory, choose A*, and run a scenario. Step through the actual trace and show `g`, `h`, `f`, and the priority frontier. The inspector highlights the Python line that emitted the event. In VS Code open `backend/app/algorithms/astar.py` or the corresponding algorithm file. Open `backend/app/knowledge_base/rules.pl` for recursive Prolog.

### What was tested and what is bounded?

The test suite uses known paths, an independent weighted relaxation oracle, exhaustive small permutations, real Prolog subprocesses, CSP backtracking, and mission-control integration. Chrome tests exercise the actual backend. The app limits grid size, job concurrency, trace storage, CSP branches and Prolog execution time. Source inspection and Prolog templates use fixed allowlists.

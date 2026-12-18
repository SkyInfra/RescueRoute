"""Editable academic report narrative. Run build.py after editing."""

section("Cover", "RescueRoute AI", "cover", cover=True)
raw('<div class="kicker">COMSATS University Islamabad / Department of Computer Science</div>'
    '<div class="hero"><div class="brand">RescueRoute AI</div>'
    f'<h1>{TITLE}</h1><p>Artificial Intelligence Lab Project Report</p></div>')
academic()
figure("combined-response.png", "RescueRoute AI emergency operations workspace",
       "Actual offline Chrome capture with medical and firefighting responders during the combined incident.", 101)

section("Title page", "Artificial Intelligence Lab Project Report", "title")
raw(f'<h2>RescueRoute AI</h2><h2>{TITLE}</h2><p>COMSATS University Islamabad</p>')
academic()
h("Scope of the submission")
p("This report documents the implemented application, its AI laboratory concepts and the observed behaviour of the local demonstration. The application combines real OpenStreetMap road geometry with simulated emergencies, vehicles, congestion, hospital capacity and response outcomes.",
  "The project demonstrates a complete decision cycle. An incident report produces facts. Rules infer capabilities and priority. Constraint reasoning selects a compatible responder. Python searches return comparable directed routes. The application chooses a valid candidate, follows its geometry and reacts to road changes.")
note("The report documents the project as a joint academic submission.")
h("Evidence supplied with the report")
p("The repository includes the final browser screenshots, compressed execution exports, audit logs, editable report source and the PDF-generation workflow. Case studies use measurements captured from the final application. Earlier captures are identified explicitly when referenced.")

section("Front matter", "Abstract and abbreviations", "abstract")
p("RescueRoute AI is a map-first simulation for teaching intelligent emergency response. An operator reports the location and observations available to a caller. Python forward and backward inference and SWI-Prolog derive and justify the required capabilities. Constraint-based assignment matches simultaneously needed roles to distinct simulated vehicles. Breadth-first, depth-first, iterative-deepening, uniform-cost and A* searches run automatically for each assigned vehicle against the same directed road snapshot.")
p("The simulator selects routes using an explicit objective and validates that every selected road is traversable. It moves responders along mapped geometry while the learner may independently replay bounded search events. Search effort, actual computation time and estimated travel time are stored as different quantities. A disruption generates a new comparison for affected vehicles and preserves earlier results. The learning workspaces demonstrate visit-order optimization, CSP, logical queries and expert-system reasoning.")
p("Final browser verification covers medical transport, fire response, combined dispatch, independent replanning, partial resource availability and the learning workflows. This educational simulator runs on locally cached maps and locally installed software. Road coverage and the emergency model limit operational interpretation.")
table("Abbreviations used", ["Term", "Meaning"], [
    ["AI", "Artificial intelligence"], ["API", "Application programming interface"], ["BFS / DFS", "Breadth-first / depth-first search"],
    ["IDS / UCS", "Iterative deepening / uniform-cost search"], ["A*", "A-star heuristic search"], ["CSP", "Constraint satisfaction problem"],
    ["ETA", "Estimated time of arrival or remaining vehicle travel"], ["GA", "Genetic algorithm"],
    ["OSM / ODbL", "OpenStreetMap / Open Database License"], ["JSON", "JavaScript Object Notation"],
    ["MRV", "Minimum remaining values"], ["WGS 84", "World Geodetic System 1984"],
])

section("Front matter", "Table of contents", "contents")
raw("{{CONTENTS}}")

section("Front matter", "List of figures", "figures")
raw("{{FIGURES}}")

section("Front matter", "List of tables", "tables")
raw("{{TABLES}}")

section("Chapter 1", "Introduction", "introduction", chapter=True)
h("Background and motivation")
p("Emergency response requires a decision about both a resource and a route. The closest station by straight-line distance can be inappropriate if its equipment does not match the call or if a directed road closure prevents access. A collision may require firefighting and medical transport at the same time. Even with identical endpoints, a route with fewer intersections can take longer than a route that uses higher-capacity roads.",
  "RescueRoute AI addresses these interactions in a setting where the instructor can trace each decision. The starting point is a map location and caller observations. The application turns those inputs into facts, allocates suitable simulation units and produces candidate routes that the class can compare.")
h("Project objectives")
listing(["Classify a report and explain the capability and priority conclusions.",
         "Assign compatible separate resources and record missing capabilities.",
         "Run five Python searches for each responder and surface intermediate and final evidence.",
         "Move simulated responders along real roads, re-evaluate affected paths and export measurable outcomes.",
         "Connect a coherent scenario to the covered search, optimization, constraint and logic exercises."])
h("Academic contribution")
p("The same graph and simulated conditions are visible to every algorithm in one experiment. This makes it possible to discuss the difference between finding any path, minimizing edges, minimizing a weighted objective and spending less computation. Recorded events connect each of these distinctions to a source line, a frontier and a road identifier.")
note("Study boundary. Cached road geometry is real. Incidents, resource availability, emergency actions and hospital capacity are part of the simulation.")

section("Chapter 2", "Problem and proposed solution", "problem", chapter=True)
h("Problem statement")
p("Static route selection assumes the road network and the task stay fixed. RescueRoute admits new reports while other simulated missions may hold resources. It models closures, traffic factors and vehicle restrictions on a directed road graph. The preferred candidate can therefore change when conditions or the response phase change.",
  "Observations can be incomplete. An accident with an unknown injury state can require medical assessment under the educational rules. A fire with explicitly no reported injuries can need firefighting alone. An accident with active fire and injuries can require both capabilities. The system reports unsupported or unassigned requirements so that the learner can distinguish classification from allocation.")
diagram("Response decision sequence", "Each output becomes the input of the next stage. Simulation ticks sustain navigation after selection.",
        [("Report", "Category, position and observations"), ("Infer", "Facts, priority and capabilities"),
         ("Assign", "Compatible reserved resources"), ("Compare and move", "Directed routes and mission events")])
h("Proposed response")
p("A typed intake API validates the report and snaps its position to the installed road network. An explainable knowledge layer determines each required capability. Domain checks and backtracking then find a feasible set of distinct resources. The routing agent compares five methods using one snapshot for each route calculation.",
  "The motion simulation continues without waiting for teaching playback. A disruption affecting the route can cause a new route comparison. A closure on a vehicle’s occupied segment can instead hold that vehicle until the segment is safe to use in the model. Historical outputs retain their calculation identities.")
h("Interpretation")
p("A reported outcome describes this simulation. It is appropriate for demonstrating search and decision-making under a controlled environment. Deployment would require validated operational policies and live data beyond the scope of this project.")

section("Chapter 3", "Requirements", "requirements", chapter=True)
table("Core functional requirements and observables", ["ID and function", "Observable acceptance criterion"], [
    ["F01 · Report", "Typed category, location and caller observations produce an admitted report or a clear validation result."],
    ["F02 · Analyze", "The incident shows derived priority, capability and supporting rules."],
    ["F03 · Allocate", "Each covered task has an eligible distinct unit. Missing tasks remain visible."],
    ["F04 · Plan", "Five Python algorithms run on the same graph snapshot per allocation."],
    ["F05 · Compare", "Measured results, grouped road sequences and trace controls appear."],
    ["F06 · Select", "A validated candidate minimizes the configured objective under deterministic ties."],
    ["F07 · Navigate", "Vehicles move along directed route geometry and complete the appropriate simulation task."],
    ["F08 · Replan", "Affected motion changes or holds safely. Other responders retain their route."],
    ["F09 · Transport", "The medical stage uses an eligible reachable mapped hospital and checks it again at pickup."],
    ["F10 · Optimize", "Compatible regional on-site visits compare real directed pairwise costs."],
    ["F11 · Teach", "The laboratory exposes actual search, optimization, CSP and inference output."],
    ["F12 · Report outcomes", "Completed or partial missions preserve the route decisions and support JSON export."],
])
h("Non-functional requirements")
p("Local rendering and checked map packs support offline use after installation. Input and execution bounds constrain workload. Clear semantic colours, accessible controls, visible focus and distinct terminal states support presentation. Independent readable algorithm files and versioned evidence support maintainability and verification.")
p("A trace is bounded and cannot postpone dispatch. The simulator exposes modelled remaining time so the instructor can distinguish performance under the objective from timing measured on the execution host.")

section("Chapter 4", "Technology stack", "stack", chapter=True)
table("Implemented components and rationale", ["Technology", "Use in RescueRoute AI"], [
    ["Python / FastAPI / Pydantic [4]", "Separates instructional algorithms from presentation. Typed requests validate coordinates, IDs and workload bounds."],
    ["React / TypeScript [6]", "Renders workspaces from typed results and keeps interactive controls separate from server-side decisions."],
    ["Vite [7]", "Serves the local development application and builds a checked static frontend bundle."],
    ["MapLibre GL JS [3]", "Draws real local geographic features, route paths, intersections and marker headings through a vector-map view."],
    ["OpenStreetMap [2]", "Supplies cached roads, features and mapped facilities under ODbL attribution."],
    ["SWI-Prolog [5]", "Executes allowlisted relational queries and a recursive reachability predicate. It checks inferred response capabilities."],
    ["WebSocket and HTTP", "WebSocket transports live application or geographical updates. Autonomous polling returns compact mission state and the selected trace on demand."],
    ["SQLite [8]", "Stores completed autonomous reports and other local scenario or experiment data."],
    ["pytest / Vitest / Playwright [9]", "Check Python logic, frontend rendering and full workflows in Chrome."],
])
h("Offline dependencies")
p("The Chrome browser, frontend dependencies, Python packages, SWI-Prolog executable and map packs must be installed before running without internet access. Fonts are distributed through installed local frontend assets. The Playwright evidence blocks external requests during targeted cases.")
p("Data, algorithms, persistence and rendering can be examined separately. A UI control sends a route or scenario request through the typed API, while individual Python files retain a clear implementation of each AI technique.")

section("Chapter 5", "System architecture", "architecture", chapter=True)
diagram("High-level architecture", "The report and trace paths share the same authoritative Python outcomes.",
        [("Chrome workspaces", "Forms, maps, plots, source panels"), ("HTTP and sockets", "Validated local interfaces"),
         ("FastAPI service", "Reports, lifecycle and algorithms"), ("Local files and SQLite", "Road packs, rules, saved reports")])
p("The React workspaces issue requests to FastAPI. Autonomous intake returns a mission identifier. Python carries out classification and allocation in a bounded worker. The browser reads current state through a lightweight snapshot and requests source-linked traces by mission and comparison identifier. The frontend reads actual edge geometry by ID and maps the coordinates using MapLibre.")
diagram("Communication during route selection", "The browser receives task state and then requests bounded playback for the selected calculation.",
        [("Send report", "JSON via loopback HTTP"), ("Return identifier", "Asynchronous admission"),
         ("Read state", "Status, candidates, and motion"), ("Read chosen trace", "Mission-scoped route recording")])
h("Component boundaries")
p("Geographical conditions and the simulation are Python objects. The service owns lifecycle and reservations. Prolog receives controlled facts and returns bindings via a predefined runner. SQLite preserves terminal reports, while frontend state handles choice of view, source and playback.")

section("Chapter 5 · continued", "Graph and allocation architecture", "graph-architecture")
diagram("Directed road graph representation", "A named or unnamed road may have parallel directed edges. Closures apply to the stored corridor.",
        [("Road intersection", "OSM node ID and WGS 84 point"), ("Directed segment", "Start, end, geometry and corridor"),
         ("Road snapshot", "Length, speed, traffic and restrictions"), ("Search result", "Ordered nodes and exact edge IDs")])
p("The dataset stores adjacency by origin. A road segment can have parallel alternatives and heading is determined from the geometry actually traversed. The application validates a returned path against directed endpoints, the road snapshot and finite coordinates.")
diagram("Allocation workflow", "The CSP works on a domain per capability and an optional human-readable rejection reason.",
        [("Capability tasks", "Derive roles from observed facts"), ("Filter domains", "Equipment, capacity and reservations"),
         ("Check access", "Road reachability and hospital needs"), ("Assign distinct units", "Maximize coverage then compare ETA")])
p("Where every needed role cannot be assigned, the solver considers bounded subsets. The mission records uncovered capabilities as missing. Active regional reservations prevent a protected simulated vehicle from being assigned twice.")

section("Chapter 5 · continued", "Mission lifecycle and replanning", "lifecycle")
diagram("Mission lifecycle", "Medical and on-site responders have different terminal paths.",
        [("Admit and analyze", "Validation and fact derivation"), ("Select and dispatch", "Feasible candidate plus reservation"),
         ("Navigate", "Interpolate on actual road geometry"), ("Complete or hold", "Transport, on-site result or partial")])
diagram("Replanning decision", "The old comparison remains in the record under its own identifier.",
        [("Road change", "Closure, reopening or traffic factor"), ("Test effect", "Inspect each responder’s current path"),
         ("Compare again", "New road snapshot for affected unit"), ("Continue or hold", "Replace path only when valid")])
h("Lifecycle invariants")
p("A locked regional admission section prevents overlapping assignment transactions. Each responder keeps its own phase, selected route and replan records. A vehicle stopped partway along an edge can remain parked and reserved in local state. Simulation supervision changes pause or speed independently of educational replay.")
h("State and timestamps")
p("Mission durations use simulated seconds. Search durations are measured wall-clock computation on the local host. Playback clocks are presentation controls. They can all differ without changing the underlying route selection or distance travelled.")

section("Chapter 6", "Breadth-first search", "algorithms", chapter=True)
p("BFS explores by edge-count depth. RescueRoute removes a node from a FIFO deque, records its depth and parent, then enqueues newly discovered open neighbours. Road IDs are retained with the parent relation, so reconstruction can identify which parallel edge was selected.")
code("BFS pseudocode", """enqueue(start); parent[start] = none
while queue is nonempty:
    node = dequeue()
    if node is goal: return reconstruct(parent)
    for each directed open neighbour:
        if unseen: store parent and edge; enqueue(neighbour)
return unreachable""")
excerpt("algorithms/bfs.py", "def bfs(", 10)
figure("bfs.png", "BFS exploration on mapped roads",
       "The FIFO queue and recorded expansion expose the search level and parent relationship.", 90)
p("For a finite graph, the usual bounds are O(V + E) time and O(V) auxiliary search storage. BFS guarantees fewest road edges under uniform edge-count scoring. Vehicle travel time is measured on the returned path and can differ from the minimum weighted arrival objective.")

section("Chapter 6 · continued", "Depth-first search", "dfs")
p("DFS pushes an unvisited neighbour and suspends the parent’s outgoing iterator. When a branch is exhausted it pops the stack and resumes the preceding branch. The first goal encountered defines the returned route. Its stack depth and branch order are directly visible in recorded events.")
code("DFS pseudocode", """push(start, outgoing iterator)
while stack is nonempty:
    if top reached goal: reconstruct path
    read next open edge at the top
    if none remains: pop and record backtrack
    else if unvisited: set parent and push neighbour""")
excerpt("algorithms/dfs.py", "    while stack:", 11)
figure("dfs.png", "DFS branch and stack replay", "The current operation and highlighted roads identify the branch represented by the stack.", 90)
p("On this finite graph with a discovered set, worst-case graph traversal uses O(V + E) time. The parent map and explicit stack use O(V) storage. The first route can be substantially longer or slower than other candidates, which makes DFS useful for explaining traversal and backtracking.")

section("Chapter 6 · continued", "Iterative deepening search", "ids")
p("IDS runs depth-limited DFS repeatedly, beginning at limit zero. The branch-local set prevents cycles on the current path. At a boundary, a remaining candidate gives a cutoff. An exhausted branch can instead return unreachable. The result preserves expansions for each pass as well as unique visits across the run.")
code("IDS pseudocode", """for limit from 0 through the configured limit:
    clear path-local state; search(start, limit)
    if found: return the path
    if exhausted without cutoffs: return unreachable
return depth limit reached""")
excerpt("algorithms/ids.py", "    if depth == limit", 8)
figure("ids.png", "IDS depth-limited geographical replay", "Repeated passes and cutoff events originate in the indexed depth-limited implementation.", 90)
p("In a tree with branching factor b and shallowest solution depth d, time is conventionally O(b^d). The active path grows with depth. This implementation additionally retains visited, incoming-edge and metric state, applies an expansion bound, and can report a depth or computation limit.")

section("Chapter 6 · continued", "Uniform-cost search", "ucs")
p("UCS prioritizes the smallest current cumulative path cost g. A min-heap stores tentative candidates. A lower-cost arrival updates its parent and pushes a new entry, while stale entries are skipped on removal. The selected weighted road snapshot supplies each movement cost.")
code("UCS pseudocode", """heap = [(0, start)]
while heap is nonempty:
    pop smallest g; discard stale entry
    if goal: reconstruct path
    for each open outgoing edge:
        candidate = g + edge cost
        if candidate improves the known cost: update and push""")
excerpt("algorithms/ucs.py", "        cost, _, node", 10)
figure("ucs.png", "UCS priority queue and cost trace", "The recorded g value uses the active routing objective and the actual open directed edge weights.", 90)
p("For nonnegative weights, the first non-stale goal pop has minimum cost. A heap with repeated tentative entries takes O((V + E) log E) time and up to O(V + E) auxiliary storage in the worst case. Frontiers contain a bounded sample in the presentation.")

section("Chapter 6 · continued", "A* heuristic search", "astar")
p("A* orders the open list by accumulated objective g plus heuristic lower bound h. The geographical implementation uses great-circle straight-line distance, or divides that distance by the maximum permitted speed for time-based costs. The priority queue holds f, h and a tie counter, plus g and the node.")
raw('<div class="formula">f(n) = g(n) + h(n)</div>')
code("A* candidate evaluation", """g_new = g(current) + cost(current, neighbour)
if g_new improves the known value:
    h_new = geographical lower bound to goal
    push(g_new + h_new, h_new, g_new, neighbour)""")
excerpt("algorithms/astar.py", "            if incumbent is None", 7)
figure("astar.png", "A* recorded geographical search", "The result and inspector expose the actual g, h and f of a Python candidate.", 87)
p("A suitable lower bound preserves optimality under nonnegative costs in the completed search. The number of expansions depends on the graph, objective and heuristic. Heap-based work has the same broad worst-case scale as UCS here. The route decision engine compares returned valid results independently of the heuristic.")

section("Chapter 6 · continued", "Hill Climbing", "hill")
p("The optimizer represents a set of compatible visits as a permutation. Costs come from directed pairwise travel calculations. A move swaps two positions. Each iteration considers the pairwise neighbours and keeps the cheapest strict improvement. The initial permutation, accepted changes and local optimum are genuine algorithm outputs.")
raw('<div class="formula">C(π) = leg(start, π₁) + Σ leg(πᵢ, πᵢ₊₁)</div>')
code("Hill Climbing pseudocode", """compute cost of the initial order
repeat up to the iteration limit:
    evaluate each pairwise swap of the current order
    if no swap lowers its cost: terminate
    accept the lowest-cost swap and record its order""")
excerpt("algorithms/hill_climbing.py", "        for first, second", 7)
figure("hill.png", "Hill Climbing visit-order improvement", "The Optimization workspace compares measured initial and improved route cost.", 82)
p("There are O(k²) pairwise swaps for k visits. Summing k legs makes a full neighbour pass O(k³) after the directed cost matrix has been computed. The method offers explainable steps and can settle at a local optimum.")

section("Chapter 6 · continued", "Genetic Algorithm", "ga")
p("Each chromosome is a visit permutation. The actual Python implementation uses a seeded random generator, tournament selection, order crossover, two-position swap mutation and elitist survivor retention. Order crossover preserves a parent slice and fills the remaining positions in the other parent’s order.")
raw('<div class="formula">fitness(π) = 1 / (1 + C(π))</div>')
code("GA pseudocode", """initialize the original order and random permutations
evaluate cost and fitness for each chromosome
for each generation:
    select parents by tournaments
    generate children through order crossover and swap mutation
    retain elite and selected survivors; record generation statistics""")
excerpt("algorithms/genetic_algorithm.py", "        observations = [", 6)
figure("ga.png", "Genetic Algorithm convergence and fitness", "The seeded run displays actual generation fitness and measured route improvements.", 82)
p("Fitness increases as directed visit cost falls. With G generations, population P and permutation length k, scoring costs O(GPk) after matrix construction. Sorting, tournaments and permutation operators add work. A fixed seed aids demonstration reproducibility. A bounded run offers no general global guarantee.")

section("Chapter 6 · continued", "Constraint satisfaction", "csp")
p("A variable represents an incident or required capability. Its domain contains compatible available resource IDs. Equipment, capacity, directed access, reservations and medical transport requirements can remove candidates. The multi-response case requires distinct vehicles for simultaneous roles.")
code("CSP pseudocode", """build a domain for every required role
choose an unassigned variable with the smallest remaining domain
try a feasible value and update domains under the constraints
if another domain becomes empty: undo and backtrack
return a legal assignment or expose unassigned roles""")
excerpt("algorithms/csp.py", "            if not vehicle.available:", 10)
figure("csp.png", "CSP geographical assignment", "The browser shows the solved allocation and recorded checks. A successful fixture can report zero backtracks.", 83)
p("With n variables of domain size d, worst-case assignment search grows as O(d^n). MRV and forward checking reduce explored alternatives. The archived deterministic rollback fixture in the regression suite exercises actual backtracking independently of this mapped result.")

section("Chapter 6 · continued", "SWI-Prolog and the knowledge base", "prolog")
p("The bridge converts server-generated typed facts to a controlled Prolog run. Queries select a predefined operation. Unification binds vehicle, equipment or node variables by matching facts and rule bodies. As an example, the eligibility rule requires appropriate equipment, availability and a reachable road connection.")
excerpt("knowledge_base/rules.pl", "suitable_vehicle(Vehicle", 13)
code("Query form for the eligible-vehicle lesson", "eligible(Vehicle, Victim).")
p("The captured practical query bound <code>Vehicle = rescue_02</code> and <code>Victim = accident_01</code>. The recommendation also returned priority 1 and the reason <code>eligible_route</code>.")
figure("prolog.png", "Actual SWI-Prolog query results", "Returned bindings and equipment rejections are visible in the Reasoning workspace.", 84)
p("The direct reachability clause consumes one directed road. The recursive clause derives additional reachable pairs. Tabled evaluation reuses solved subgoals and controls recursion over cycles in the finite scoped fact graph. The laboratory query scope and runtime limit bound the lesson.")

section("Chapter 6 · continued", "Expert systems and intelligent agents", "expert")
p("Working memory begins with reported facts. Forward chaining fires rules whose premises are present and adds newly derived facts. Backward chaining starts from a requested capability and searches for a supporting rule and provable premises. RescueRoute uses both views to show why a response was inferred.")
diagram("Reasoning and agent cycle", "An observed road change re-enters the same perceive and plan cycle during navigation.",
        [("Perceive", "Report observations or road event"), ("Infer and plan", "Rules, allocation and route candidates"),
         ("Act", "Dispatch and advance simulation"), ("Inspect evidence", "Bindings, proof and mission events")])
figure("forward.png", "Forward chaining conclusion", "The displayed derived fact came from matching premises against scenario memory.", 74)
figure("backward.png", "Backward chaining proof", "The proof view shows the selected goal and supporting premises returned by Python.", 57)
p("The agent architecture separates decision policy from graph search, motion and presentation. SWI-Prolog independently checks capability bindings for the autonomous report. The rule set models classroom policy and relies on the observations supplied to it.")

section("Chapter 7", "Multi-emergency response", "multiple", chapter=True)
p("The report category and caller observations are independent inputs. Fire, injury, entrapment and flooding facts can add capabilities. The medical task may require transport. Firefighting and specialized rescue complete through distinct simulated on-site events.")
table("Incident observations and possible derived effects", ["Input or observation", "Classroom response"], [
    ["Medical; road accident with injuries", "Medical assessment, a compatible ambulance and hospital evaluation when transport applies."],
    ["Building fire; vehicle fire", "Firefighting. An independent injury fact can additionally require medical response."],
    ["Collapse with trapped people", "Specialized rescue. Medical response is derived when supported by injury or policy."],
    ["Flood or water hazard", "Water-rescue capability when supported by the report. Additional facts can add other roles."],
    ["Required unit held elsewhere", "Allocation can be partial. Uncovered capabilities remain visible in the final report."],
])
figure("classification.png", "Combined incident classification",
       "The briefing displays backend facts, required capabilities and distinct assigned responders.", 87)
p("Resource reservations are regional. Different incidents may run concurrently when separate units are available. Priority classification currently informs the educational decision and is not a global queue. The simulator preserves protected transport and records unavailability.")

section("Chapter 7 · continued", "Vehicles and route independence", "vehicles")
figure("specialized-rescue.png", "Specialized rescue and medical response", "A trapped-person collapse exercises compatible rescue and medical allocations.", 91)
h("Vehicle-specific constraints")
p("Fire brigade vehicles avoid stored service, track, footway, path, steps and cycleway classes under the educational vehicle policy. The route comparison uses those restrictions for every candidate generated for that fire responder. Hospital access is considered for medical transport. Capacity, fuel and staffed availability use simulation data.")
h("Vehicle state and navigation")
p("The motion engine advances by time and draws the position by interpolating along the current edge polyline. Vehicle heading comes from the local direction of that polyline. The map symbols identify the unit type and allow selected responder inspection alongside accessible vehicle buttons.")
h("Shared and independent state")
p("Regional reservations ensure distinct allocations. Each member still keeps a separate comparison, route, navigation phase, progress and local outcome. These boundaries make it possible for only the ambulance in a combined incident to replan.")

section("Chapter 8", "Geographical routing and live replay", "routing", chapter=True)
p("Coordinates use WGS 84 longitude and latitude. The map preserves the direction and geometry of each cached OpenStreetMap road. Road length is stored in metres. Nominal travel estimates divide segment length by the modeled speed, multiplied by the traffic factor where configured. Hazard-adjusted cost can add a penalty with seconds-equivalent units.")
figure("combined-search.png", "Geographical comparison workspace", "Three panels show separate bounded Python searches over the same road network. Autonomous replay also offers a combined overlay.", 90)
h("Truthful playback")
p("A route calculation stores backend event numbers, source locations, opened directions, node identities and frontier samples. The frontend plays back those events using a separate clock. A poll can display waiting or computing while work is under way. Computations that finish between refreshes can appear directly as final data.")
h("Route selection")
p("The valid candidate with minimum objective wins. The default objective is estimated travel time. Equal objective values are compared by travel time, distance, edge count and algorithm name. Identical road sequences are grouped. Candidate geometry has algorithm-specific styles, while a thick green outlined route indicates the selected decision.")

section("Chapter 8 · continued", "Synchronized inspection and performance", "synchronized")
figure("side-by-side.png", "Synchronized BFS and A* inspection", "Both maps use one geographical extent and playback clock. The searches retain distinct event sequences and frontiers.", 84)
p("The individual view exposes the selected operation, candidates and data structure. The source inspector highlights the recorded Python line. IDS additionally retains later depth-pass milestones to make successive cutoffs visible.")
figure("performance.png", "Performance charts for a fire-brigade response", "The charts distinguish distance, estimated travel, objective cost, expanded nodes and computation time.", 68)
p("A short computation can find a long vehicle route. Millisecond timings vary across machines and runs. ETA and objective cost describe the saved road snapshot rather than observed public traffic.")

section("Chapter 9", "Interface and presentation design", "interface", chapter=True)
figure("command.png", "Autonomous command workspace", "The map remains prominent. Regional availability and simulation context are shown alongside the workspaces.", 95)
h("Visual system")
p("The command bar uses Deep Navy, Rescue Orange accents and light content surfaces. Semantic colours identify fire, route success and connection state. The selected route outline remains visually separable from nearby candidate paths. Type-specific vehicle symbols have a heading marker, while accessible buttons provide a second way to inspect responders.")
h("Interaction")
p("The report form asks for incident facts and a geographic point. The contextual briefing shows facts, capabilities and allocations. Detailed source, rule and trace information can be opened as needed. The relevant comparison remains visible while the vehicle moves.")
h("Projector and laptop use")
p("Presentation mode increases emphasis on results and provides classroom shortcuts. Regional and desktop layouts preserve the map and workspace navigation. Narrow metric tables can scroll inside their own container to retain the supplied measures and termination information.")

section("Chapter 9 · continued", "Intake and final outputs", "outputs")
figure("reporting.png", "Incident reporting form", "The operator supplies an incident type and relevant observations. The backend chooses the response resources and searches.", 80)
figure("table.png", "Final outputs and selected result", "The five rows show measured outcomes for one responder. The selected card explains the route and equivalent outcomes.", 83)
p("The report panel keeps per-responder work separate and identifies the active route stage. The table displays a dash for unavailable measures. JSON export preserves full backend measurements, rules and historical comparisons.")

def scenario_rows(case, responder=0):
    return data["cases"][case]["responders"][responder]["comparisons"][0]["routes"]

def summary(case, responder=0, comparison=0):
    entry = data["cases"][case]["responders"][responder]
    plan = entry["comparisons"][comparison]
    selected = next(row for row in plan["routes"] if row["algorithm"] == plan["winner"])
    return entry, plan, selected

def case_note(case, responder=0):
    unit, plan, win = summary(case, responder)
    return (f'{unit["id"]} selected {win["algorithm"].upper().replace("ASTAR", "A*")} '
            f'for {n(win["distance_m"])} m with {n(win["travel_seconds"])} s ETA and '
            f'{n(win["path_cost"], 3)} {win["cost_unit"]} objective cost.')

section("Chapter 10", "Case study 1 · Medical emergency", "case-medical", chapter=True)
p("The browser reported a mapped Islamabad medical emergency at 33.6501° N, 73.1579° E with injury observed. The rules required medical capability. The model uses one affected person for capacity planning if the report leaves the count unknown.")
p(case_note("ambulance"))
table("Medical response comparison on one snapshot", ["Search", "State", "Distance m", "ETA s", "Cost s", "Expanded", "Compute ms"], route_rows(scenario_rows("ambulance")))
figure("ambulance.png", "Automatic medical dispatch and search", "The ambulance moves on its chosen mapped route while the search recording may be inspected.", 82)
p(f'The exported medical mission recorded {n(data["cases"]["ambulance"]["responders"][0]["distance_traveled_m"])} m across response and transport. The transport stage selected an eligible mapped hospital and retained its own route comparison.')

section("Chapter 10 · continued", "Case study 2 · Building fire", "case-fire")
p("The building fire was reported at 33.655° N, 73.152° E with no injuries reported. The rule set required firefighting. The fire-specific road restrictions remained active throughout the five route calculations.")
p(case_note("fire"))
table("Fire response comparison on one snapshot", ["Search", "State", "Distance m", "ETA s", "Cost s", "Expanded", "Compute ms"], route_rows(scenario_rows("fire")))
figure("fire.png", "Fire brigade geographical dispatch", "The engine has an independent route and search recording. The mission ends with a simulated fire response at the scene.", 82)
p("This case separates capability inference from reporting location. The vehicle finishes a fire operation, while the medical transport phase is absent because the report did not require it.")

section("Chapter 10 · continued", "Case study 3 · Combined collision", "case-combined")
p("The user reported a collision at 33.6501° N, 73.1579° E with active fire and injuries. The capability rules inferred both medical response and firefighting. The allocation chose distinct compatible units, each with a separate response-stage road comparison.")
p(case_note("combined", 0), case_note("combined", 1))
table("Combined incident responders and terminal distance", ["Responder", "Type", "Mission outcome", "Travelled m"], [
    [unit["id"], unit["type"], unit["status"], n(unit["distance_traveled_m"])]
    for unit in data["cases"]["combined"]["responders"]
])
figure("combined-response.png", "Combined emergency and both responders", "Chrome verifies independent selections and simultaneous geographical motion.", 86)
p("The medical and fire outcomes have different semantics. The ambulance can proceed to transport after scene arrival. The engine completes a simulated firefighting response. The exported case provides the status and measurements for both units.")

section("Chapter 10 · continued", "Case study 4 · Road closure", "case-closure")
replan = data["cases"]["combined"]["responders"][0]["replans"][0]
p(f'The combined case closed directed edge <code>{replan["edge"]}</code> on the ambulance’s route after dispatch. The affected responder ran a new five-search comparison against the updated conditions. The unaffected engine retained its path.')
table("Ambulance remaining route before and after the closure", ["Measure", "Before", "After"], [
    ["Remaining ETA (s)", n(replan["old_remaining_s"]), n(replan["new_remaining_s"])],
    ["Remaining objective cost (s)", n(replan["old_remaining_cost"], 4), n(replan["new_remaining_cost"], 4)],
    ["Remaining distance (m)", n(replan["old_remaining_m"]), n(replan["new_remaining_m"])],
])
figure("closure.png", "Actual replacement search after the closure", "The map records the affected route and Python explores a new snapshot. The separate engine continues.", 95)
p("These measurements describe the remaining route at disruption time. The replacement search itself may start at the next intersection while the vehicle finishes an open occupied segment. Accordingly, the comparison’s unprefixed candidate and the remaining mission estimate can differ.")
p("The earlier comparison remains available under its own ID and road conditions. Selecting it in Recorded calculation replays historical events without replacing the current dispatch decision.")

section("Chapter 10 · continued", "Additional verified outcomes", "additional")
figure("unavailable.png", "Partial response with an unavailable engine", "An older mission holds the simulated fire brigade. The new report exposes the missing capability and the medical unit can complete.", 88)
figure("mission.png", "Completed mission outcome and export", "The report identifies the incident, vehicle decisions, travelled distance and modeled completion.", 82)
p("The regression additionally checks rescue at a collapse, injury-only road accidents, regional access and independent reservations. The downloadable JSON and evidence manifest preserve the difference between these scenarios and the four case studies.")

section("Chapter 11", "Results and performance", "performance", chapter=True)
table("Medical case search work and route structure", ["Search", "Road edges", "Expanded", "Unique", "Peak frontier", "Compute ms"], [
    [row["algorithm"].upper().replace("ASTAR", "A*"), n(row.get("path_length"), 0),
     n(row.get("expanded"), 0), n(row.get("unique"), 0), n(row.get("max_frontier"), 0), n(row.get("compute_ms"))]
    for row in scenario_rows("ambulance")
])
h("Route and computation are separate")
p("BFS minimizes the number of traversed edges. UCS minimizes weighted path cost under the configured objective. A* uses a heuristic bound to guide the search toward the goal. DFS accepts its first reachable goal, while IDS repeats shallow passes and may expand the same node at several limits. Even when methods return equal-cost geometry, they can have different expansion and frontier counts.")
h("Visit-order performance")
table("Observed geographical visit-order optimization", ["Algorithm", "Initial cost", "Optimized cost", "Reduction", "Final order"], [
    [name, n(values["initial_cost"], 3) + " s", n(values["best_cost"], 3) + " s",
     n(100 * (values["initial_cost"] - values["best_cost"]) / values["initial_cost"]) + "%",
     " → ".join(values["best"])]
    for name, values in data["optimization"].items()
])
p("The optimization uses directed legs between visits and modelled cost. The captured order is a result for this fixture. Execution time is a point measurement on the local machine with trace recording and should not be generalized to larger regions.")
note("Compare the recorded objective values for selection and the separate compute-ms values for execution effort. The classroom simulation provides point results without a statistical performance claim.")

section("Chapter 11 · continued", "Measured search profiles", "measured-charts")
p("The following panels summarize the same response-stage medical experiment tabulated in Chapter 10. All candidates used the same start, goal and snapshot. Each panel uses its own unit and scale.")
measured_chart("Five measured algorithm profiles",
               "Bars are derived directly from the exported medical response results. The distance, ETA and objective panels describe the returned paths, while expanded nodes and milliseconds describe search effort.",
               scenario_rows("ambulance"))
h("Reading the comparison")
p("A route distance in metres can be longer while its predicted arrival time is shorter if the route uses higher-speed roads. Under the time objective, the route ETA and objective may match at the displayed precision. Hazard weighting can separate them. Multiple algorithms can return the same road sequence despite different node and timing measurements.")
p("A local timing measurement includes instrumentation overhead and can vary with browser and machine workload. The Python algorithm may finish before Chrome receives its next status refresh. The replay speed is separately set in recorded steps per second.")

section("Chapter 12", "AI lab manual traceability", "traceability", chapter=True)
table("Instructional concepts and project evidence", ["Lab", "Concept and implementation", "Demonstration and result"], [
    ["01", "Python fundamentals · geography/network.py :: Dataset", "Validated coordinates and preserved directed road geometry."],
    ["02", "Python collections · algorithms/common.py :: SearchRun", "Frontier, parent state and visited collections visible in source and traces."],
    ["03", "BFS · algorithms/bfs.py :: bfs", "Actual FIFO and edge-count route in the search and medical comparison."],
    ["04", "DFS · algorithms/dfs.py :: dfs", "Actual stack, depth and recorded backtracking in the search workspace."],
    ["05", "IDS · algorithms/ids.py :: ids, depth_limited", "Iteration depth and cutoff are real events. Depth limit tested."],
    ["06", "UCS · algorithms/ucs.py :: ucs", "Priority by g, actual relaxed candidate and weighted optimum."],
    ["07", "A* · algorithms/astar.py :: astar", "g, h and f visible. Regression compares weighted cost with UCS."],
    ["08", "Hill Climbing · algorithms/hill_climbing.py :: hill_climbing", "Measured initial and improved order, next-neighbour steps."],
    ["10", "GA · algorithms/genetic_algorithm.py :: genetic_algorithm", "Seeded generations, selection, crossover, mutation and survival."],
    ["11", "CSP · algorithms/csp.py :: assign_domains", "Compatibility and real solved allocation. Separate rollback fixture."],
    ["12", "Prolog · knowledge_base/rules.pl :: eligible/2", "SWI-Prolog binds compatible resource and victim pairs."],
    ["13", "Complex knowledge base · rules.pl :: reachable/2", "Tabled recursion derives directed reachability."],
    ["14", "Expert systems · expert_system/ and knowledge_base/expert.pl", "Python forward facts and backward proof, SWI-Prolog recommendation."],
])
p("The lab numbering is retained from the project traceability matrix, where 09 and 15 are examination slots. The submission course and code on the cover are the academic details supplied for this report.")
p("Each listed instructional topic is exercised by the evidence set, the existing regression suite or both. The autonomous workflow integrates the same implementation paths and supplements the individual lessons.")

section("Chapter 13", "Software testing and verification", "testing", chapter=True)
table("Final test and build results", ["Check", "Observed evidence"], [
    ["Python regression", data["checks"]["python"]],
    ["Chrome full suite and reruns", data["checks"]["chrome"]],
    ["Frontend unit tests", data["checks"]["vitest"]],
    ["Lint, formatting and production", data["checks"]["build"]],
    ["Published dependency advisories", data["checks"]["audits"]],
    ["Offline behaviour", "External Chrome requests blocked for geographical and autonomous scenarios against the local services."],
])
table("Representative test cases", ["ID", "Input or scenario", "Expected and observed result", "Status"], [
    ["T01", "Medical and fire reports", "Compatible resources dispatched and incident-specific completion exported.", "Passed"],
    ["T02", "Combined fire and injury", "Separate responders, comparisons and geography. No duplicate assignment.", "Passed"],
    ["T03", "Road closure and reserved unit", "Affected vehicle replans. An unavailable role is reported honestly.", "Passed"],
    ["T04", "Unreachable, cancelled or exhausted search", "Explicit terminal state with unavailable route measures.", "Passed"],
    ["T05", "Unsafe Prolog input, invalid file or route identifiers", "Rejected by query allowlists or API validation.", "Passed"],
    ["T06", "Three desktop/projector viewports", "Workspace controls and shell remain within the viewport.", data["checks"]["layout"]],
])
p("Counts describe the named runs. They are not measured test coverage. Protocol and resource checks include loopback binding, request bounds, Prolog interfaces, source access restrictions, reservation consistency and bounded trace capture.")

section("Chapter 13 · continued", "Verification evidence and failure handling", "reliability")
figure("verification.png", "Verification output captured in Chrome", "The page shows excerpts from the actual pytest, Playwright, frontend and dependency commands.", 103)
h("Reliability observations")
p("Typed request checks reject invalid coordinates and identifiers. A local process boundary and an allowlist restrict Prolog access. Job budgets prevent indefinite algorithm work. Road closure handling protects a held vehicle’s position when its occupied segment is no longer traversable under the simulation model.")
p("Browser tests verify source highlighting, actual plotted road IDs, route movements, candidate grouping, exports and offline execution. A three-resolution pass checks workspace placement. Screenshots and compressed exports provide independent context for the counts.")
note("Warnings and any reruns appear in the acceptance audit so a reviewer can trace the final result to its recorded run.")

section("Chapter 14", "Limitations and future work", "limitations", chapter=True)
h("Current boundaries")
listing(["Emergency activities and vehicle, hospital and traffic conditions are simulated.",
         "Routing depends on the selected installed geographical extract. Missing or unsuitable roads may prevent access.",
         "Replay retains bounded events and sampled frontiers. Full result metrics remain available when events are truncated.",
         "Regional reservations protect admitted tasks. The system has no global priority queue, automatic retry or preemption.",
         "ETA uses stored road characteristics and modelled modifiers. It has not been validated against operational arrival times.",
         "The command bar reports current simulated regional availability. A particular unit may be ineligible once constraints are evaluated for a new report."])
h("Future engineering")
p("A larger validated dataset would improve coverage. A global scheduling policy would require clearly specified priorities and safeguards for ongoing tasks. Real integrations would require authorization, operational protocols, live telemetry, human oversight, accessibility review and independent safety evaluation.")
h("Scope of the conclusion")
p("The application is intended for university demonstration and analysis of AI techniques. The report evaluates observed simulation behaviour and local software verification.")

section("Chapter 15", "Conclusion", "conclusion", chapter=True)
p("RescueRoute AI demonstrates an explainable emergency decision cycle. It converts a reported situation into facts, derives capabilities, allocates compatible responders and compares real routes over directed geographical data. Each allocated responder advances through a separate simulated mission. Closures produce visible, measured replacement decisions for affected routes.")
p("The workspace connects automatically selected routes with readable source and execution evidence. It gives the instructor several ways to teach a concept, including the combined map, individual replay, synchronized comparisons, technical panels and exported outputs.")
p("The recorded cases show distinct medical, firefighting and combined outcomes. The software testing checks input limits, reachability, reservations, offline operation, persistence and major browser workflows. The project supports analysis of algorithms and the consequences of their assumptions without claiming operational emergency readiness.")

section("References", "References", "references", chapter=True)
raw("""<ol>
<li>S. Russell and P. Norvig, <em>Artificial Intelligence: A Modern Approach</em>, 4th US ed. [Online]. Available: <a href="https://aima.cs.berkeley.edu/">aima.cs.berkeley.edu</a>.</li>
<li>OpenStreetMap contributors, “Copyright and License.” [Online]. Available: <a href="https://www.openstreetmap.org/copyright">openstreetmap.org/copyright</a>.</li>
<li>MapLibre, “MapLibre GL JS Documentation.” [Online]. Available: <a href="https://maplibre.org/maplibre-gl-js/docs/">maplibre.org/maplibre-gl-js/docs</a>.</li>
<li>FastAPI, “FastAPI Documentation.” [Online]. Available: <a href="https://fastapi.tiangolo.com/">fastapi.tiangolo.com</a>.</li>
<li>SWI-Prolog, “Documentation.” [Online]. Available: <a href="https://www.swi-prolog.org/pldoc/">swi-prolog.org/pldoc</a>.</li>
<li>React, “React Documentation.” [Online]. Available: <a href="https://react.dev/">react.dev</a>.</li>
<li>Vite, “Getting Started.” [Online]. Available: <a href="https://vite.dev/guide/">vite.dev/guide</a>.</li>
<li>SQLite, “About SQLite.” [Online]. Available: <a href="https://sqlite.org/about.html">sqlite.org/about.html</a>.</li>
<li>Playwright, “Installation.” [Online]. Available: <a href="https://playwright.dev/docs/intro">playwright.dev/docs/intro</a>.</li>
</ol>""")
p("Implementation and results are referenced by repository path, figure and scenario throughout the report. The geographical browser evidence preserves OpenStreetMap contributor attribution.")

section("Appendix A", "Installation and demonstration", "install", chapter=True)
p("Install Node.js, Python 3.12, SWI-Prolog and Google Chrome for local verification. Project dependencies and the necessary geographical packs must be available before offline demonstrations. The repository setup script installs its Python and Node dependencies.")
code("Run from the RescueRoute project directory", """./scripts/rescueroute setup
./scripts/rescueroute verify
./scripts/rescueroute start
./scripts/rescueroute status
# Open http://127.0.0.1:5173
# Clean shutdown
./scripts/rescueroute stop""")
listing(["Medical demonstration. Report injury at 33.6501° N, 73.1579° E. Pause search replay while the vehicle continues, then show hospital transport.",
         "Fire demonstration. Report a building fire at 33.655° N, 73.152° E. Show the fire-specific comparison and simulated scene completion.",
         "Combined demonstration. Report a road accident with fire and injuries. Select responders separately. Apply a road closure ahead on one route and open the original comparison.",
         "Academic demonstration. Run both visit-order optimizers, execute CSP, then use Reasoning for Prolog, forward chaining and backward proof."])
p("For a reproducible check, use a fresh simulation or wait for active resources to become available. The exact starting locations can change after earlier runs.")

section("Appendix B", "Repository and verification record", "repository", chapter=True)
table("Source structure for review", ["Path", "Purpose"], [
    ["backend/app/algorithms/", "Python search, optimization and allocation algorithms."],
    ["backend/app/agents/", "Report policy, response rules, assignment and route decision logic."],
    ["backend/app/geography/", "Validated map extracts, road snapshots, geometry, motion and geographic service endpoints."],
    ["backend/app/knowledge_base/ and expert_system/", "Controlled Prolog queries, facts and rules, plus explicit Python proof algorithms."],
    ["frontend/src/geo/", "Geographical workspaces, map, routes, replay and autonomous panel."],
    ["backend/tests/ and frontend/tests/", "Python logic and service tests plus real browser scenarios."],
    ["artifacts/final-report/", "Screenshots, actual measurements, audit excerpts and the evidence manifest."],
    ["deliverables/report-source/", "Editable content, print style and PDF build scripts."],
])
excerpt("agents/dispatch_routing.py", "    return min(", 10)
p(f'<b>Verified application revision</b> <code>{data["revision"]}</code>. The report and evidence are preserved alongside that application revision in local Git.')
p("Run the complete developer check through <code>./scripts/rescueroute test</code>. The acceptance audit records the actual runs used for this report and any remaining limitations.")

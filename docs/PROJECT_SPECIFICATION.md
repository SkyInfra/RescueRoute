# RESCUEROUTE — COMPLETE MASTER DEVELOPMENT PROMPT

## 1. ROLE AND RESPONSIBILITY

Act as a senior Python developer, artificial intelligence engineer, algorithm specialist, full-stack software engineer, simulation engineer, UI/UX designer, security engineer, and software quality assurance engineer.

Your responsibility is to design, develop, integrate, execute, test, debug, and document a complete university Artificial Intelligence semester project named RescueRoute.

You are working inside a newly created project folder opened in Visual Studio Code.

Do not merely provide implementation suggestions, code snippets, static mockups, or a project skeleton.

Create the actual files, implement the complete application, run the application, inspect its behavior, resolve errors, and verify its functionality.

Work proactively through all development phases. Do not stop after completing the initial setup or frontend design.

The submission deadline is December 18, 2026. Prioritize efficient development while maintaining algorithm correctness, functionality, security, code readability, and visual quality.

## 2. PROJECT INFORMATION

**Project Name:** RescueRoute

**Full Title:** RescueRoute — AI-Powered Disaster Response and Intelligent Rescue Planning Simulator

**Project Type:** Artificial Intelligence Semester Project

**University:** COMSATS University Islamabad

**Developer:** Muhammad Haseeb Akhtar

**Registration Number:** SP25-BSE-024

**Academic Reference:** CSC 462 Artificial Intelligence Lab Manual SP22 V3.1

**Primary Programming Language:** Python

**Project Domains:**

- Artificial Intelligence
- Intelligent Agents
- Search Algorithms
- Heuristic Search
- Pathfinding
- Optimization
- Constraint Satisfaction
- Knowledge Representation
- First Order Logic
- Expert Systems
- Interactive Simulation
- Explainable Artificial Intelligence

## 3. PROJECT VISION

Develop a professional, interactive emergency response simulation platform where intelligent rescue agents operate inside a virtual city affected by disasters.

The city contains roads, buildings, hospitals, fire stations, rescue centers, trapped victims, ambulances, fire trucks, dangerous areas, blocked roads, and different terrain conditions.

The system must demonstrate how classical AI algorithms solve practical rescue problems.

Users must be able to:

- Create and modify disaster scenarios.
- Position rescue vehicles and victims.
- Introduce obstacles and dangerous areas.
- Select different AI search algorithms.
- Watch algorithms explore the environment.
- Observe rescue vehicles following calculated routes.
- Compare different algorithms on identical scenarios.
- Optimize multi-victim rescue sequences.
- Allocate rescue resources using constraints.
- Query an intelligent knowledge base.
- Observe expert system reasoning.
- Examine the actual Python source code.
- Review measurable algorithm performance.

The project must combine a professional emergency operations command center with an interactive AI laboratory.

The project is an educational simulator, not an operational emergency response or medical decision-making system.

## 4. DEVELOPMENT ENVIRONMENT

The development machine is:

- MacBook Air M1, 2020
- Apple Silicon ARM64
- 16 GB RAM
- 512 GB SSD
- macOS
- Visual Studio Code
- Git installed
- Node.js and npm installed
- Homebrew availability to be verified
- Python availability to be verified
- SWI-Prolog may already be installed
- Docker Desktop installed but not required

Optimize the application for this hardware.

Do not introduce unnecessary infrastructure.

Do not require Kubernetes, Docker, AWS, external AI APIs, paid services, or internet connectivity during normal application execution.

## 5. ENVIRONMENT INSPECTION AND SETUP

Before implementation:

1. Inspect the current project directory.
2. Check the operating system and architecture.
3. Check available RAM and disk space.
4. Check Python versions.
5. Check Node.js and npm versions.
6. Check Homebrew.
7. Check SWI-Prolog.
8. Check Git.
9. Check available application ports.
10. Inspect any existing project files.

Reuse compatible installed dependencies.

Create a project-local Python virtual environment named `.venv`.

Do not modify the global Python environment unnecessarily.

If dependencies are missing:

- Explain why they are required.
- Provide the exact installation commands.
- Group related installation requests together.
- Request approval where required.
- Verify successful installation.

Do not reinstall working dependencies.

Do not delete unrelated files, modify other projects, or perform unnecessary system-wide changes.

## 6. MANDATORY TECHNOLOGY STACK

### Backend

- Python 3.11 or 3.12, depending on installed compatible versions
- FastAPI
- Uvicorn
- Pydantic
- Python standard library
- Collections
- Dataclasses
- Heapq
- Random
- Math
- Time
- Asyncio
- SQLite where persistent storage is necessary
- Pytest

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- shadcn/ui
- PixiJS
- React Flow
- Framer Motion or its compatible Motion package
- Recharts
- Lucide React
- Zustand where useful
- TanStack Query where useful
- Read-only syntax-highlighted code viewer

### Communication

- REST APIs
- WebSockets for simulation updates and algorithm execution events
- Structured JSON responses

### Knowledge Representation

- SWI-Prolog
- Prolog facts
- Prolog rules
- Recursive predicates
- Prolog queries
- Unification
- Backtracking
- Python-based forward chaining
- Python-based backward chaining
- Prolog-based expert system reasoning

### Quality Assurance

- Pytest
- Ruff
- TypeScript type checking
- ESLint
- Prettier
- Vitest
- Playwright

Use compatible, stable dependency versions and maintain lockfiles.

Avoid unnecessary dependencies and excessive architectural complexity.

## 7. NON-NEGOTIABLE PYTHON REQUIREMENTS

The instructor places significant emphasis on Python programming and AI implementation.

Therefore:

- Implement all core AI algorithms manually in Python.
- Do not implement the core AI algorithms in JavaScript or TypeScript.
- Do not use NetworkX, SciPy optimizers, DEAP, OR-Tools, or similar libraries as replacements for the required instructional algorithms.
- Standard Python data structures and utility libraries are permitted.
- React must primarily handle presentation, user interaction, and visualization.
- Python must control simulation state, algorithm execution, pathfinding, optimization, resource allocation, and decision-making.
- SWI-Prolog must perform genuine logical inference.
- Every major algorithm must have its own clearly named Python source file.
- Use meaningful variable names.
- Add useful comments and docstrings.
- Avoid unnecessary abstractions that make the algorithms difficult to explain.
- Include straightforward function signatures and readable implementations.

A student should be able to open an algorithm file and explain its logic during a university viva.

Do not sacrifice algorithm readability for unnecessary software engineering complexity.

## 8. AI LAB MANUAL COVERAGE

The following 13 instructional labs are mandatory.

Labs 09 and 15 are examination labs and do not require separate algorithm implementations.

### LAB 01 — PYTHON REVISION

Demonstrate:

- Variables
- Data types
- Conditional statements
- Loops
- Functions
- Classes and objects
- Modules
- Exception handling
- Input validation

Apply these concepts throughout the simulation and backend.

Create a simple academic explanation identifying where these concepts are used.

### LAB 02 — PYTHON COLLECTIONS

Use:

- Lists
- Tuples
- Dictionaries
- Sets
- Stacks
- Queues
- Priority queues

Practical applications:

- City grid representation
- Vehicle collections
- Victim collections
- Visited nodes
- Search frontiers
- Route storage
- Resource assignments
- Knowledge base facts

Provide a data structure inspector within the AI laboratory.

Show actual collection contents during algorithm execution.

### LAB 03 — BREADTH FIRST SEARCH

Implement BFS manually using `collections.deque`.

Application:

Find the shortest rescue path in terms of the number of movements when all movement costs are equal.

Required implementation:

- Initial state
- Goal state
- Queue
- Visited set
- Parent tracking
- Neighbor expansion
- Path reconstruction
- Unreachable goal handling

Required visualization:

- Current node
- Queue contents
- Visited nodes
- Frontier nodes
- Search expansion order
- Final rescue path
- Ambulance movement

Display:

- Nodes explored
- Path length
- Total path cost
- Execution time
- Maximum frontier size

Clearly explain that BFS guarantees the shortest path in number of edges for an unweighted graph, not necessarily the minimum weighted cost.

### LAB 04 — DEPTH FIRST SEARCH

Implement DFS manually using a stack or recursion.

Application:

Explore possible rescue routes through the city.

Required implementation:

- Stack or recursive calls
- Visited set
- Neighbor exploration
- Backtracking
- Goal detection
- Path reconstruction

Required visualization:

- Current search branch
- Stack contents
- Visited nodes
- Backtracking events
- Final route

Demonstrate a scenario where DFS finds a valid route that is longer than the BFS route.

Explain that DFS does not guarantee the shortest path.

### LAB 05 — ITERATIVE DEEPENING SEARCH

Implement Depth-Limited Search and Iterative Deepening Search manually.

Application:

Find a victim by progressively increasing the permitted search depth.

Required implementation:

- Depth limit starting at zero
- Depth-limited DFS
- Increasing depth limits
- Path-based cycle prevention
- Cutoff handling
- Goal detection
- Maximum depth protection
- Termination when appropriate

Required visualization:

- Current depth limit
- Current recursion depth
- Explored nodes
- Cutoff events
- Backtracking
- Repeated search iterations
- Final route

Use small, suitable scenarios for IDS demonstrations because large cyclic environments can make iterative deepening expensive.

Do not allow IDS to freeze the application.

### LAB 06 — UNIFORM COST SEARCH

Implement UCS manually using `heapq`.

Application:

Find the rescue route with the lowest total movement cost.

Introduce weighted terrain:

- Normal road: cost 1
- Congested road: cost 3
- Damaged road: cost 5
- Dangerous road: cost 8
- Blocked road: impassable

These are configurable educational simulation values.

Required implementation:

- Priority queue
- Cumulative path cost
- Best-known cost tracking
- Parent tracking
- Stale queue entry handling
- Goal detection when removed from the priority queue
- Path reconstruction

Required visualization:

- Weighted terrain
- Current cumulative cost
- Priority queue contents
- Explored nodes
- Selected minimum-cost path

Provide a scenario where a longer route has a lower total cost than a shorter dangerous route.

### LAB 07 — A* SEARCH ALGORITHM

Implement A* manually using `heapq`.

Application:

Guide rescue vehicles toward victims using actual movement cost and estimated remaining distance.

Use:

`f(n) = g(n) + h(n)`

Where:

- `g(n)` is the cumulative movement cost.
- `h(n)` is the estimated remaining cost.
- `f(n)` is the estimated total cost.

For four-directional grid movement, implement Manhattan distance:

`h(n) = (abs(x1 - x2) + abs(y1 - y2)) * minimum_movement_cost`

Ensure the heuristic remains admissible and consistent under the supported movement model.

Required implementation:

- Open set
- Priority queue
- Best-known g scores
- Heuristic calculation
- f scores
- Parent tracking
- Stale entry handling
- Goal detection
- Path reconstruction

Required visualization:

- Current node
- Open set
- Expanded nodes
- g(n)
- h(n)
- f(n)
- Final path
- Moving rescue vehicle

Provide an educational panel explaining each calculation for the selected node.

Compare A* with UCS on weighted maps and verify that both return the same optimal cost under the supported assumptions.

### LAB 08 — HILL CLIMBING

Implement Hill Climbing manually.

Application:

Optimize the order in which a rescue vehicle visits multiple victims.

Example initial rescue sequence:

`V3 → V1 → V5 → V2 → V4`

Generate neighboring solutions by swapping two victims.

Evaluate each sequence using the same documented route-cost function.

Accept a neighboring solution if it improves the objective.

Required implementation:

- Initial solution
- Neighbor generation
- Objective function
- Neighbor evaluation
- Accepted improvements
- Local optimum detection
- Termination conditions
- Optional seeded random restarts

Required visualization:

- Original rescue route
- Current rescue route
- Neighboring solutions
- Current cost
- Candidate cost
- Accepted or rejected move
- Improvement history
- Convergence chart

Explain local maxima or local minima, plateaus, and why Hill Climbing does not guarantee a global optimum.

### LAB 10 — GENETIC ALGORITHM

Implement a complete Genetic Algorithm manually.

Application:

Optimize rescue sequences for multiple victims.

Represent each chromosome as a permutation of victim identifiers.

Example:

`[V2, V4, V1, V5, V3]`

Required components:

- Chromosome encoding
- Gene representation
- Initial population
- Fitness evaluation
- Parent selection
- Tournament selection or another documented selection method
- Order crossover suitable for permutations
- Swap mutation
- Survivor selection
- Elitism
- Generation history
- Termination conditions
- Configurable population size
- Configurable mutation rate
- Configurable crossover rate
- Configurable number of generations
- Reproducible random seeds

Ensure crossover and mutation do not produce missing or duplicated victims.

Use actual traversable route costs between locations rather than straight-line distance alone.

Handle unreachable locations explicitly.

Required visualization:

- Population table
- Individual chromosomes
- Fitness values
- Selected parents
- Crossover process
- Mutation process
- Survivor selection
- Best chromosome
- Best rescue route
- Generation number
- Best and average fitness graphs

Compare Hill Climbing and Genetic Algorithm using identical objective functions and scenarios.

Do not guarantee that the Genetic Algorithm always produces a better solution.

Report actual measured results.

### LAB 11 — CONSTRAINT SATISFACTION PROBLEM

Implement a genuine CSP solver manually.

Application:

Assign rescue vehicles to victims while respecting available resources.

Define:

**Variables:** Victims requiring rescue.

**Domains:** Eligible rescue vehicles for each victim.

**Constraints:**

- Vehicle availability
- Vehicle type
- Rescue equipment
- Remaining capacity
- Victim accessibility
- Fuel or battery availability
- Maximum permitted mission cost
- Assignment compatibility
- Hospital capacity where applicable

Required implementation:

- Variables
- Domains
- Constraint functions
- Consistency checking
- Backtracking
- Forward checking
- Minimum Remaining Values
- Assignment validation
- Unsatisfiable problem handling

Required visualization:

- Variables
- Available domains
- Current assignments
- Rejected assignments
- Constraint violations
- Backtracking steps
- Final valid assignment

Include a scenario where a nearby vehicle cannot rescue a victim because it lacks the required equipment.

The CSP engine must reject that assignment and select another valid vehicle if one exists.

### LAB 12 — INTRODUCTION TO PROLOG

Implement actual SWI-Prolog integration.

Create `.pl` files containing rescue-related facts and rules.

Example facts:

```prolog
vehicle(ambulance1, ambulance).
vehicle(firetruck1, firetruck).
victim(victim1, critical).
victim(victim2, moderate).
available(ambulance1).
equipment(ambulance1, medical_kit).
equipment(firetruck1, fire_equipment).
requires(victim1, medical_kit).
```

Example rule:

```prolog
suitable_vehicle(Vehicle, Victim) :-
    available(Vehicle),
    requires(Victim, Equipment),
    equipment(Vehicle, Equipment).
```

Demonstrate:

- Facts
- Rules
- Predicates
- Constants
- Variables
- Queries
- Unification
- Multiple query results

The interface must execute genuine Prolog queries through a safe, controlled backend integration.

Do not return hardcoded responses that imitate Prolog.

### LAB 13 — COMPLEX KNOWLEDGE BASE

Extend the Prolog knowledge base to support:

- Road connectivity
- Vehicle capabilities
- Victim requirements
- Rescue zones
- Hazard classifications
- Hospital availability
- Recursive reachability
- Rescue eligibility
- Resource relationships

Demonstrate:

- Recursive rules
- Unification
- Backtracking
- Multiple logical conditions
- Inference
- Relationships between facts

Use cycle-safe recursion for graph reachability.

Implement a knowledge graph that displays relationships derived from the actual knowledge base.

Provide predefined safe queries and their real results.

### LAB 14 — EXPERT SYSTEMS

Implement a genuine rule-based rescue expert system in Prolog, integrated with Python.

Include:

- Knowledge base
- Working memory
- Inference engine
- Knowledge acquisition mechanism
- User interface
- Explanation facility
- Recommendations

Also implement separate educational Python forward-chaining and backward-chaining engines.

Forward chaining must begin with known facts and repeatedly apply matching rules until a conclusion is reached or no new facts can be derived.

Backward chaining must begin with a goal and determine which rules and facts can establish it.

Use cycle protection and meaningful termination conditions.

Example educational rules:

- If a victim is classified as critical, assign high rescue priority.
- If a zone is dangerous and a vehicle lacks the required equipment, reject the assignment.
- If a road is blocked, exclude it from route planning.
- If a vehicle is unavailable, consider another eligible vehicle.
- If no valid route exists, report that the victim is currently unreachable.

Required visualization:

- Initial facts
- Applicable rules
- Fired rules
- Derived facts
- Goal
- Subgoals
- Proof or inference tree
- Final recommendation
- Explanation of the decision

The system must clearly distinguish known facts, inferred conclusions, and unresolved conditions.

These rules are simplified educational simulation rules, not clinical triage guidance.

## 9. INTELLIGENT AGENTS

Implement a simple, understandable intelligent agent architecture.

Use Python classes with clearly defined perception, decision, and action methods.

### Agent 1 — Rescue Vehicle Agent

Responsibilities:

- Perceive its current position.
- Receive an assigned victim.
- Request a route from the selected algorithm.
- Follow the route.
- Detect route changes.
- Replan when necessary.
- Reach the victim.
- Complete the simulated rescue mission.

### Agent 2 — Incident Monitoring Agent

Responsibilities:

- Monitor disaster events.
- Detect newly blocked roads.
- Detect hazard changes.
- Update the simulation environment.

### Agent 3 — Dispatch Agent

Responsibilities:

- Identify pending victims.
- Consult expert system recommendations.
- Request CSP-based resource assignments.
- Dispatch eligible vehicles.

### Agent 4 — Optimization Agent

Responsibilities:

- Evaluate rescue sequences.
- Run Hill Climbing or Genetic Algorithm.
- Recommend improved rescue plans.

### Agent 5 — Knowledge and Reasoning Agent

Responsibilities:

- Update structured facts.
- Execute Prolog queries.
- Perform logical inference.
- Explain recommendations.

Keep the agent architecture straightforward.

Do not introduce LLM-based agents, external AI services, or unnecessary multi-agent frameworks.

Demonstrate intelligent agents through their actual perception, decision, and action cycle.

## 10. CITY SIMULATION ENGINE

Build a detailed interactive virtual city.

Use Python as the authoritative simulation engine and PixiJS as the visual rendering engine.

### City Representation

Represent the city internally as a two-dimensional grid or graph.

Each cell should contain relevant properties:

- Coordinates
- Terrain type
- Traversability
- Movement cost
- Hazard level
- Occupancy
- Optional facility identifier

Support four-directional movement by default.

Use a shared environment model across all algorithms.

### City Elements

Include:

- Roads
- Intersections
- Residential buildings
- Commercial buildings
- Hospitals
- Fire stations
- Rescue centers
- Parks
- Trees
- Water areas
- Bridges where supported
- Blocked roads
- Damaged buildings
- Fire zones
- Rescue vehicles
- Trapped victims

Create visually polished original vector graphics, procedural assets, or appropriately licensed local assets.

Do not rely on remote image services during normal execution.

### Simulation Behavior

Implement:

- Vehicle movement
- Vehicle dispatch
- Victim assignment
- Rescue arrival
- Simulated victim pickup
- Hospital delivery where appropriate
- Mission completion
- Dynamic road blocking
- Dynamic hazard changes
- Route recalculation
- Multiple rescue vehicles
- Collision or occupancy handling
- Simulation clock
- Mission event history

Use a deterministic simulation tick system.

Prevent vehicles from moving through blocked cells or buildings.

Prevent two vehicles from occupying conflicting cells simultaneously using a simple documented reservation or waiting mechanism.

Do not claim advanced multi-agent pathfinding unless genuinely implemented.

### Simulation Controls

Include:

- Start
- Pause
- Resume
- Stop
- Reset
- Restart scenario
- Step forward
- Animation speed
- Simulation speed
- Algorithm selection
- Zoom
- Pan
- Grid overlay toggle
- Route visibility toggle
- Search visualization toggle

Separate actual algorithm execution time from animation playback time.

## 11. MANDATORY FUNCTIONAL MODULES

Implement all 13 functional modules.

### Module 1 — City Environment and Map Engine

Manage the virtual city, terrain, roads, buildings, movement costs, and obstacles.

### Module 2 — Disaster and Incident Simulation

Create, update, and manage simulated fires, earthquakes, floods, road blockages, and building collapse incidents.

### Module 3 — Rescue Agent Simulation

Manage intelligent rescue vehicles, their movement, mission states, and rescue actions.

### Module 4 — Classical Search Engine

Implement BFS, DFS, and IDS with genuine execution traces.

### Module 5 — Cost-Based and Heuristic Search Engine

Implement UCS and A* with weighted terrain and heuristic visualization.

### Module 6 — Dynamic Route Replanning

Recalculate vehicle routes when obstacles or hazards change.

### Module 7 — Rescue Sequence Optimization

Implement Hill Climbing and Genetic Algorithm.

### Module 8 — Intelligent Resource Allocation

Implement CSP-based vehicle assignment and constraint validation.

### Module 9 — Prolog Knowledge Base

Manage facts, rules, recursive predicates, and controlled queries.

### Module 10 — Explainable Expert System

Implement rule-based decisions, forward chaining, backward chaining, and explanations.

### Module 11 — Algorithm Comparison and Benchmarking

Run fair comparisons on identical environments and collect actual performance measurements.

### Module 12 — Scenario and Map Editor

Allow users to create, modify, save, load, and reset custom disaster scenarios.

### Module 13 — AI Code Inspector and Mission Analytics

Display actual Python source code, execution traces, data structures, algorithm variables, mission statistics, and experimental reports.

All modules must have genuine functional implementations.

## 12. MANDATORY APPLICATION SCREENS

Implement ten fully functional screens with consistent navigation.

### SCREEN 01 — COMMAND CENTER

Purpose: Provide an overview of the rescue operation.

Include:

- Total victims
- Active incidents
- Available rescue vehicles
- Vehicles currently dispatched
- Victims rescued
- Unreachable victims
- Mission time
- Mission completion progress
- Current city overview
- Recent mission events
- Rescue resource status
- Algorithm usage statistics
- Live system status

Every statistic must come from actual application state.

### SCREEN 02 — LIVE RESCUE SIMULATION

This is the primary flagship screen.

Layout:

- Left navigation sidebar
- Top mission statistics
- Large interactive city map
- Right algorithm control panel
- Bottom execution trace and event timeline

Include:

- Detailed city rendering
- Moving ambulances
- Moving fire trucks
- Victims
- Dynamic obstacles
- Animated hazards
- Search frontier visualization
- Visited nodes
- Final routes
- Route recalculation
- Vehicle status indicators
- Mission controls
- Live performance statistics

The teacher must be able to select an algorithm and watch it operate.

Provide a toggle between realistic city view and educational grid view.

### SCREEN 03 — SEARCH ALGORITHM LABORATORY

Provide dedicated demonstrations for:

- BFS
- DFS
- IDS
- UCS
- A*

Include:

- Interactive grid
- Initial state
- Goal state
- Search tree
- Current node
- Frontier
- Visited nodes
- Parent relationships
- Search order
- Queue or stack contents
- Current algorithm variables
- Actual Python source code
- Explanation panel
- Step-by-step execution
- Final result

Provide suitable examples for each algorithm.

### SCREEN 04 — ALGORITHM COMPARISON ARENA

Allow users to compare two or more search algorithms using identical map snapshots.

Support all five search algorithms.

Display synchronized visualizations side by side.

Compare:

- Goal reached
- Path length
- Total path cost
- Nodes expanded
- Unique nodes visited
- Maximum frontier size
- Actual computation time
- Search order

Include comparison charts and a results table.

Clearly distinguish weighted and unweighted optimization objectives.

Do not present one algorithm as universally superior.

### SCREEN 05 — RESCUE OPTIMIZATION

Implement interactive Hill Climbing and Genetic Algorithm demonstrations.

Include:

- Multi-victim map
- Initial rescue sequence
- Current rescue sequence
- Optimized rescue sequence
- Original cost
- Current cost
- Best cost
- Improvement percentage
- Fitness charts
- Generation history
- Neighboring solutions
- Chromosome table
- Parent selection
- Crossover visualization
- Mutation visualization
- Survivor selection

Allow users to modify algorithm parameters within safe limits.

Provide side-by-side original and optimized rescue routes.

### SCREEN 06 — RESOURCE ALLOCATION

Provide a complete CSP visualization.

Include:

- Available vehicles
- Victims
- Vehicle capabilities
- Variables
- Domains
- Constraints
- Assignment matrix
- Current assignments
- Rejected assignments
- Backtracking trace
- Constraint explanations
- Final valid assignment

Allow users to modify resource availability and observe how the solver responds.

Include a reproducible unsatisfiable scenario.

### SCREEN 07 — INTELLIGENT KNOWLEDGE BASE

Include:

- Prolog facts
- Prolog rules
- Predicate explorer
- Controlled query interface
- Query results
- Variable bindings
- Recursive relationship visualization
- Knowledge graph
- Rule explanations
- Structured fact editing

Display the actual Prolog source code.

Provide examples demonstrating unification and backtracking.

Do not expose unrestricted Prolog execution.

### SCREEN 08 — EXPERT SYSTEM

Include:

- Scenario facts
- Working memory
- Forward-chaining mode
- Backward-chaining mode
- Prolog expert reasoning
- Fired rules
- Derived facts
- Inference tree
- Goal evaluation
- Final recommendation
- Explanation panel

Show why a particular rescue vehicle or rescue priority was selected.

### SCREEN 09 — MISSION ANALYTICS AND REPORTS

Include:

- Mission history
- Victims rescued
- Rescue completion time
- Pathfinding performance
- Algorithm comparison charts
- Optimization improvements
- Resource allocation results
- Incident history
- Mission success and failure counts

Support exporting actual results as JSON and CSV.

Do not fabricate performance data.

Clearly label simulated mission measurements.

### SCREEN 10 — SCENARIO AND MAP EDITOR

Allow users to:

- Create a new city.
- Modify existing maps.
- Add roads.
- Add buildings.
- Add hospitals.
- Add rescue centers.
- Place victims.
- Place ambulances.
- Place fire trucks.
- Add obstacles.
- Add fire zones.
- Modify terrain costs.
- Change victim severity.
- Change vehicle equipment.
- Save scenarios.
- Load scenarios.
- Import validated JSON scenarios.
- Export scenarios.
- Reset scenarios.

Validate all positions and map properties.

Prevent invalid overlapping objects where necessary.

Include undo and redo if feasible without compromising core functionality.

## 13. AI CODE INSPECTOR — CRITICAL ACADEMIC FEATURE

The AI Code Inspector is mandatory.

Integrate it into the Search Laboratory, Optimization, CSP, and Expert System screens.

It must display actual source code from the project.

Include:

- Source filename
- Function name
- Syntax highlighting
- Line numbers
- Current execution stage
- Relevant source line highlighting
- Current variables
- Data structure contents
- Algorithm explanation
- Execution trace
- Time and space complexity
- Algorithm advantages
- Algorithm limitations

For A*, show:

- Current node
- Neighbor
- g score
- h score
- f score
- Priority queue

For BFS, show the queue.

For DFS, show the stack or recursive search state.

For IDS, show the depth limit.

For UCS, show cumulative path costs.

For Hill Climbing, show current and candidate objective values.

For Genetic Algorithm, show chromosomes and fitness.

For CSP, show assignments and rejected constraints.

For expert systems, show facts and inference rules.

Implement structured trace events directly inside the actual Python algorithms.

Map trace events to corresponding source sections.

Do not fabricate code execution highlighting.

Expose source code through a fixed allowlist of project algorithm files.

Never allow arbitrary filesystem access through the Code Inspector.

## 14. ALGORITHM TRACE ARCHITECTURE

Use a consistent structured trace format.

Example:

```json
{
  "run_id": "unique-run-id",
  "algorithm": "astar",
  "step": 12,
  "event": "expand_node",
  "current_node": [4, 7],
  "frontier": [],
  "visited": [],
  "g": 12,
  "h": 6,
  "f": 18,
  "message": "Expanding the node with the lowest estimated total cost."
}
```

Adapt fields according to the algorithm.

Trace events may include:

- Algorithm started
- Node discovered
- Node expanded
- Neighbor evaluated
- Frontier updated
- Backtracking
- Depth cutoff
- Goal reached
- Search failed
- Candidate evaluated
- Improvement accepted
- Parent selected
- Crossover performed
- Mutation performed
- Constraint rejected
- Rule fired
- Inference completed

Provide playback controls:

- Play
- Pause
- Next step
- Previous step
- Restart
- Speed adjustment
- Timeline seeking

Use real execution traces for playback.

Do not substitute randomly generated animation for algorithm execution.

## 15. PROFESSIONAL UI/UX DESIGN

Create a premium emergency operations command center.

The interface should look like a professionally designed engineering application, not a basic student CRUD dashboard.

### Brand Identity

Project name: RescueRoute

Tagline: Intelligent Decisions. Faster Rescue.

Create an original RescueRoute logo using a combination of route navigation and emergency rescue symbolism.

Create:

- Application logo
- SVG logo
- Favicon
- Consistent branding assets

### Color Palette

Use the approved Racing Orange identity.

- Primary Racing Orange: `#FF6A00`
- Secondary Orange: `#FF9A3C`
- Deep Navy: `#0B1424`
- Main Background: `#080E19`
- Surface: `#162235`
- Elevated Surface: `#1E293B`
- Border: `#334155`
- Primary Text: `#F8FAFC`
- Secondary Text: `#94A3B8`
- Muted Text: `#64748B`
- Electric Blue: `#3B82F6`
- Cyan: `#06B6D4`
- Purple: `#8B5CF6`
- Success Green: `#22C55E`
- Warning Yellow: `#EAB308`
- Emergency Red: `#EF4444`

Use orange for branding, selected navigation, primary controls, and highlighted routes.

Use semantic colors consistently.

Do not use excessive gradients, unnecessary glow effects, or overwhelming animations.

### Typography

- Inter for general interface text.
- JetBrains Mono for source code, coordinates, algorithm values, and execution logs.

Bundle compatible font assets locally if licensing permits.

### Layout

Include:

- Collapsible navigation sidebar
- Professional header
- Consistent page titles
- Contextual control panels
- Spacious cards
- Interactive charts
- Status indicators
- Tooltips
- Accessible controls
- Clear legends
- Loading states
- Empty states
- Error states
- Connection status

Prioritize the MacBook Air display resolution and browser presentation.

Ensure the interface also adapts to smaller screens.

### Map Rendering

Use PixiJS for smooth 2D rendering.

Implement:

- Detailed top-down city tiles
- Building shadows
- Road markings
- Intersections
- Vehicle sprites
- Animated vehicle movement
- Hazard overlays
- Search overlays
- Route overlays
- Selection indicators
- Zoom and pan
- Grid view
- Realistic city view

The underlying map geometry must match the Python environment exactly.

Visual buildings must correspond to blocked cells.

Vehicle animations must follow actual calculated paths.

Do not make the visual environment inconsistent with the AI environment.

### Performance

- Target smooth rendering on Apple Silicon.
- Avoid unnecessary React re-renders.
- Avoid rendering thousands of individual React DOM nodes for the map.
- Use PixiJS efficiently.
- Bound simulation size and trace storage.
- Use lazy loading where beneficial.
- Respect reduced-motion preferences.

## 16. PREBUILT DEMONSTRATION SCENARIOS

Include at least 15 reproducible scenarios.

### Scenario 1 — Basic Rescue

One ambulance and one victim on a simple map.

Demonstrates basic pathfinding.

### Scenario 2 — BFS Shortest Path

Multiple equal-cost routes.

Demonstrates shortest path in an unweighted environment.

### Scenario 3 — DFS Exploration

A map containing branches and dead ends.

Demonstrates depth-first exploration and backtracking.

### Scenario 4 — IDS Depth Search

A small map with a goal at a known search depth.

Demonstrates increasing depth limits.

### Scenario 5 — Weighted Terrain

A short expensive route and a longer cheaper route.

Demonstrates UCS.

### Scenario 6 — A* Heuristic Navigation

A map with multiple alternative routes.

Demonstrates heuristic-guided search.

### Scenario 7 — Unreachable Victim

A victim surrounded by impassable obstacles.

Demonstrates correct failure handling.

### Scenario 8 — Dynamic Road Blockage

A road becomes blocked while a vehicle is moving.

Demonstrates route recalculation.

### Scenario 9 — Multiple Rescue Vehicles

Several vehicles and several victims.

Demonstrates intelligent agents and dispatch.

### Scenario 10 — Hill Climbing Optimization

A deliberately inefficient initial victim visiting sequence.

Demonstrates local improvement.

### Scenario 11 — Genetic Algorithm Optimization

A larger multi-victim route optimization problem.

Demonstrates population-based optimization.

### Scenario 12 — CSP Equipment Constraint

A nearby vehicle lacks required equipment.

Demonstrates rejection of an invalid assignment.

### Scenario 13 — Unsatisfiable CSP

Insufficient compatible rescue resources.

Demonstrates solver failure and explanation.

### Scenario 14 — Prolog and Expert Reasoning

A rescue situation requiring logical inference and rule-based recommendations.

Demonstrates facts, rules, unification, backtracking, and inference.

### Scenario 15 — Complete Disaster Mission

A larger city containing multiple incidents, victims, vehicles, hazards, and blocked roads.

Demonstrates the integrated application:

1. Incident detection.
2. Expert system reasoning.
3. CSP assignment.
4. Pathfinding.
5. Rescue vehicle movement.
6. Dynamic replanning.
7. Mission completion.
8. Performance reporting.

Provide deterministic initial conditions and random seeds where applicable.

Do not hardcode successful algorithm results.

## 17. RECOMMENDED PROJECT STRUCTURE

Use a clean and understandable structure similar to:

```text
RescueRoute/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── api/
│   │   ├── algorithms/
│   │   │   ├── bfs.py
│   │   │   ├── dfs.py
│   │   │   ├── ids.py
│   │   │   ├── ucs.py
│   │   │   ├── astar.py
│   │   │   ├── hill_climbing.py
│   │   │   ├── genetic_algorithm.py
│   │   │   ├── csp.py
│   │   │   └── common.py
│   │   ├── agents/
│   │   │   ├── rescue_agent.py
│   │   │   ├── incident_agent.py
│   │   │   ├── dispatch_agent.py
│   │   │   ├── optimization_agent.py
│   │   │   └── reasoning_agent.py
│   │   ├── simulation/
│   │   │   ├── environment.py
│   │   │   ├── engine.py
│   │   │   ├── terrain.py
│   │   │   ├── vehicle.py
│   │   │   ├── victim.py
│   │   │   ├── incident.py
│   │   │   └── scenario.py
│   │   ├── expert_system/
│   │   │   ├── inference.py
│   │   │   ├── forward_chaining.py
│   │   │   ├── backward_chaining.py
│   │   │   └── explanation.py
│   │   ├── knowledge_base/
│   │   │   ├── facts.pl
│   │   │   ├── rules.pl
│   │   │   ├── expert.pl
│   │   │   └── prolog_bridge.py
│   │   ├── models/
│   │   ├── services/
│   │   ├── storage/
│   │   └── utils/
│   └── tests/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── pages/
│   │   ├── simulation/
│   │   ├── visualization/
│   │   ├── hooks/
│   │   ├── stores/
│   │   ├── services/
│   │   ├── types/
│   │   ├── styles/
│   │   └── assets/
│   └── tests/
├── scenarios/
├── scripts/
├── docs/
├── artifacts/
├── .github/
├── .gitignore
├── .env.example
├── requirements.txt
├── AGENTS.md
├── DEVELOPMENT_STATUS.md
└── README.md
```

Adapt the structure if necessary.

Avoid creating empty placeholder files merely to match the directory structure.

## 18. BACKEND API REQUIREMENTS

Implement documented APIs for:

- System health
- Scenario listing
- Scenario loading
- Scenario creation
- Scenario validation
- Scenario import and export
- Simulation initialization
- Simulation start
- Simulation pause
- Simulation resume
- Simulation reset
- Simulation stepping
- Incident creation
- Vehicle management
- Victim management
- Search execution
- Algorithm comparison
- Optimization execution
- CSP execution
- Prolog queries
- Expert system inference
- Algorithm source inspection
- Mission reports

Provide FastAPI Swagger documentation.

Use consistent request and response schemas.

Return meaningful error messages.

Validate all inputs using Pydantic.

Use appropriate HTTP status codes.

Implement WebSocket connections for actual simulation and algorithm progress.

Handle connection loss and reconnection correctly.

The frontend must never display fabricated live data when the backend is disconnected.

## 19. SECURITY REQUIREMENTS

Security and functionality are non-negotiable.

Implement appropriate security controls for a local educational application.

### Local Execution

- Bind services to localhost by default.
- Do not expose the application publicly without explicit configuration.
- Restrict CORS to the configured frontend origin.
- Validate WebSocket origins.
- Do not require unnecessary external accounts.
- Do not collect personal information.

### Input Validation

Validate:

- Coordinates
- Grid dimensions
- Terrain costs
- Vehicle identifiers
- Victim identifiers
- Scenario names
- Algorithm parameters
- Population sizes
- Generation counts
- Depth limits
- Uploaded scenario data

Reject invalid and excessively large inputs.

### Prolog Security

- Do not execute arbitrary user-supplied Prolog programs.
- Use predefined query templates and allowlisted predicates.
- Validate structured arguments.
- Avoid unsafe string interpolation.
- Prevent shell injection.
- Invoke subprocesses without `shell=True`.
- Apply execution timeouts.
- Restrict Prolog file access.
- Prevent arbitrary filesystem operations.

### Filesystem Security

- Prevent path traversal.
- Restrict source inspection to approved algorithm files.
- Restrict scenario storage to designated directories.
- Validate imported JSON.
- Apply file size limits.
- Do not use unsafe deserialization.

### Resource Protection

- Bound search execution.
- Bound recursion.
- Bound trace size.
- Bound map size.
- Bound optimization iterations.
- Apply cancellation and timeouts.
- Prevent simultaneous jobs from exhausting resources.
- Do not block the FastAPI event loop with long CPU-intensive computations.

### Dependency and Secret Security

- Use compatible pinned dependencies.
- Maintain dependency lockfiles.
- Scan for known vulnerabilities.
- Never commit credentials or secrets.
- Include a proper `.gitignore`.
- Do not expose internal stack traces to normal users.
- Avoid unnecessary privileged commands.

Do not weaken security controls merely to make tests pass.

## 20. ALGORITHM CORRECTNESS AND TESTING

Every required algorithm must have automated correctness tests.

### Search Tests

Test:

- Start equals goal.
- Adjacent goal.
- Simple map.
- Multiple routes.
- Cyclic graph.
- Blocked start.
- Blocked goal.
- Unreachable goal.
- Invalid coordinates.
- Weighted terrain.
- Deterministic neighbor ordering.
- Correct path reconstruction.

Verify:

- BFS finds the shortest number of edges on unweighted maps.
- DFS returns a valid path when one exists.
- IDS finds the shallowest solution within its supported limits.
- UCS finds the minimum weighted cost.
- A* matches UCS optimal cost under admissible heuristic assumptions.
- Returned paths contain only legal movements.
- Reported costs equal the actual path costs.

### Optimization Tests

Verify:

- Valid chromosome permutations.
- Correct fitness evaluation.
- Valid crossover.
- Valid mutation.
- Survivor selection.
- Elitism.
- Deterministic seeded behavior.
- Hill Climbing does not accept worse moves in its standard mode.
- Unreachable locations are handled correctly.
- Reported improvements are calculated accurately.

Use exhaustive enumeration on very small optimization problems as an independent correctness reference where appropriate.

### CSP Tests

Verify:

- Valid assignments.
- Constraint rejection.
- Domain filtering.
- Forward checking.
- Backtracking.
- Unsatisfiable problems.
- Vehicle capacity.
- Equipment compatibility.
- Assignment completeness.

### Prolog and Expert System Tests

Verify:

- Actual SWI-Prolog execution.
- Facts.
- Rules.
- Variable bindings.
- Recursive reachability.
- Multiple query results.
- Forward chaining.
- Backward chaining.
- Rule explanations.
- Cycle protection.
- Rejection of unsafe queries.

### Simulation Tests

Verify:

- Vehicle movement.
- Obstacle avoidance.
- Dynamic replanning.
- Mission completion.
- Victim rescue.
- Pause and resume.
- Reset.
- Simulation state consistency.
- Collision or occupancy rules.
- Invalid scenario handling.

### Frontend Tests

Verify:

- All ten screens load.
- Navigation works.
- Algorithm controls work.
- Map editing works.
- Search visualization works.
- Code Inspector works.
- Optimization controls work.
- CSP results display correctly.
- Prolog queries work.
- Expert system explanations display correctly.
- Scenario saving and loading work.
- Error and disconnected states work.

Run Playwright end-to-end tests against the actual backend.

Do not rely exclusively on mocked frontend tests.

## 21. PERFORMANCE MEASUREMENT

Use `time.perf_counter()` or an appropriate high-resolution timer.

Measure:

- Actual algorithm computation time
- Nodes expanded
- Unique nodes visited
- Path length
- Path cost
- Maximum frontier size
- Optimization iterations
- Best objective value
- CSP backtracking count
- Inference rule count
- Mission completion time

For fair comparisons:

- Use identical map snapshots.
- Use identical starting and goal positions.
- Use identical terrain costs.
- Use identical objective functions.
- Document algorithm parameters.
- Use fixed random seeds when appropriate.
- Separate computation time from visualization time.

When possible, benchmark repeated executions and report median values.

Do not invent statistics or guarantee performance improvements.

## 22. DOCUMENTATION REQUIREMENTS

Create the following documentation.

### README.md

Include:

- Project introduction
- Problem statement
- Project objectives
- Features
- Technology stack
- Architecture
- Actual application screenshots
- AI lab coverage
- Installation instructions
- Startup commands
- Usage instructions
- Demonstration scenarios
- Testing instructions
- Security considerations
- Known limitations
- Developer information

### docs/PROJECT_SPECIFICATION.md

Store the complete approved project specification.

### docs/ARCHITECTURE.md

Include:

- System architecture diagram
- Component relationships
- Frontend and backend communication
- Simulation architecture
- AI algorithm architecture
- Knowledge base integration
- Data flow

Use Mermaid diagrams where useful.

### docs/AI_LAB_TRACEABILITY.md

Create a table containing:

- Lab number
- Lab topic
- Implemented concept
- Source file
- Function or class
- Application screen
- Demonstration scenario
- Automated test
- Verification status

Include all 13 instructional labs.

Mark Labs 09 and 15 as examinations.

### docs/ALGORITHM_GUIDE.md

Explain every algorithm in simple English.

For each algorithm include:

- Definition
- Purpose
- Data structures
- Step-by-step logic
- Pseudocode
- Practical RescueRoute application
- Source file
- Example
- Time complexity
- Space complexity
- Advantages
- Limitations

### docs/VIVA_PREPARATION.md

Prepare a detailed viva guide.

Include likely questions and straightforward answers about:

- Python programming
- Lists, dictionaries, sets, queues, and stacks
- State-space representation
- BFS
- DFS
- IDS
- UCS
- A*
- Heuristics
- Manhattan distance
- Hill Climbing
- Genetic Algorithm
- CSP
- Prolog
- Unification
- Backtracking
- First Order Logic
- Forward chaining
- Backward chaining
- Expert systems
- Intelligent agents
- Simulation architecture
- API integration
- Algorithm visualization
- Security
- Testing

Explain how to locate and demonstrate the actual Python code.

### docs/DEMONSTRATION_GUIDE.md

Prepare a structured 10–15 minute university demonstration.

Recommended sequence:

1. Introduce the project.
2. Show the virtual city.
3. Demonstrate BFS.
4. Demonstrate DFS.
5. Compare UCS and A*.
6. Show IDS depth limits.
7. Open the AI Code Inspector.
8. Introduce a dynamic road blockage.
9. Demonstrate Hill Climbing.
10. Demonstrate Genetic Algorithm.
11. Demonstrate CSP.
12. Execute a Prolog query.
13. Demonstrate expert system reasoning.
14. Run the complete rescue mission.
15. Present measured results and limitations.

Include exact controls, expected observations, and suitable scenario names.

### docs/COMPLETION_AUDIT.md

Record:

- Implemented features
- Verified features
- Partially verified features
- Unimplemented features
- Test evidence
- Known limitations
- Outstanding issues

Do not mark a feature complete without evidence.

### DEVELOPMENT_STATUS.md

Maintain throughout development.

Include:

- Current phase
- Completed tasks
- Remaining tasks
- Test results
- Blockers
- Next actions

### AGENTS.md

Create persistent development instructions for Codex.

Include:

- Project objectives
- Python-first AI requirements
- Coding conventions
- Security requirements
- UI design rules
- Testing requirements
- Git workflow
- Completion criteria

## 23. STARTUP AND SHUTDOWN EXPERIENCE

Make the application easy to launch.

Create project scripts supporting commands similar to:

```bash
./scripts/rescueroute setup
./scripts/rescueroute verify
./scripts/rescueroute start
./scripts/rescueroute status
./scripts/rescueroute test
./scripts/rescueroute stop
```

The startup script should:

- Verify required dependencies.
- Activate or use the project virtual environment.
- Start the backend.
- Start the frontend.
- Check service readiness.
- Print the correct local URLs.
- Report startup errors.
- Avoid starting duplicate processes.

The shutdown script should stop only processes started by RescueRoute.

Use PID tracking and appropriate process validation.

Never terminate unrelated applications.

Preferred development URLs:

- Frontend: `http://127.0.0.1:5173`
- Backend: `http://127.0.0.1:8000`
- API documentation: `http://127.0.0.1:8000/docs`

If ports are occupied, detect the conflict and report or configure an alternative safely.

Ensure the application can restart after normal shutdown.

Normal application execution should not require internet connectivity after dependencies are installed.

## 24. GIT AND VERSION CONTROL

The current folder may not yet be a Git repository.

Inspect its status.

If necessary, initialize a local Git repository.

Create a proper `.gitignore`.

Exclude:

- Virtual environments
- Node modules
- Build caches
- Temporary files
- Secrets
- Private local configuration
- Unnecessary generated files

Create meaningful local commits after verified milestones.

If an authorized GitHub remote is later configured, automatically push safe, tested changes to that remote.

Do not invent a GitHub repository URL.

Do not push to an unrelated repository.

Do not force-push, rewrite remote history, or bypass branch protections.

Before pushing:

- Review the diff.
- Run relevant tests.
- Run formatting and lint checks.
- Check for secrets.
- Verify the intended remote.

Report commit hashes and test results.

## 25. DEVELOPMENT PHASES

Execute the project in the following order.

### PHASE 1 — ENVIRONMENT AND FOUNDATION

- Inspect environment.
- Initialize project.
- Create virtual environment.
- Install required dependencies.
- Create backend foundation.
- Create frontend foundation.
- Create documentation files.
- Establish local startup workflow.
- Verify backend and frontend communication.

### PHASE 2 — CORE PYTHON SEARCH ALGORITHMS

- Implement environment model.
- Implement BFS.
- Implement DFS.
- Implement IDS.
- Implement UCS.
- Implement A*.
- Implement common search result structures.
- Implement execution traces.
- Write correctness tests.

### PHASE 3 — CITY AND RESCUE SIMULATION

- Implement simulation engine.
- Implement vehicles and victims.
- Implement disaster events.
- Implement mission state.
- Implement movement.
- Implement route recalculation.
- Implement agent behavior.
- Implement WebSocket updates.

### PHASE 4 — OPTIMIZATION AND CSP

- Implement Hill Climbing.
- Implement Genetic Algorithm.
- Implement CSP.
- Implement optimization traces.
- Implement constraint traces.
- Create reproducible experiments.
- Write automated tests.

### PHASE 5 — PROLOG AND EXPERT SYSTEM

- Create Prolog facts.
- Create Prolog rules.
- Implement safe Prolog integration.
- Implement complex knowledge base.
- Implement Prolog expert system.
- Implement Python forward chaining.
- Implement Python backward chaining.
- Implement explanation traces.
- Write integration tests.

### PHASE 6 — PROFESSIONAL UI FOUNDATION

- Create design system.
- Implement branding.
- Create navigation.
- Create shared components.
- Implement responsive layouts.
- Implement charts.
- Implement loading and error states.

### PHASE 7 — INTERACTIVE CITY RENDERING

- Implement PixiJS map.
- Create city graphics.
- Render buildings and roads.
- Render vehicles and victims.
- Render hazards.
- Implement search overlays.
- Implement route overlays.
- Animate vehicle movement.
- Implement map controls.

### PHASE 8 — COMPLETE ALL TEN SCREENS

- Integrate every screen with actual backend functionality.
- Implement Algorithm Comparison Arena.
- Implement AI Code Inspector.
- Implement optimization visualizations.
- Implement CSP visualizations.
- Implement knowledge graph.
- Implement inference visualization.
- Implement scenario editor.
- Implement analytics and reports.

### PHASE 9 — INTEGRATION AND DEMONSTRATION SCENARIOS

- Create all 15 scenarios.
- Connect intelligent agents.
- Connect expert reasoning.
- Connect resource allocation.
- Connect pathfinding.
- Connect vehicle movement.
- Connect mission analytics.
- Verify the complete disaster mission.

### PHASE 10 — TESTING, SECURITY, AND UI AUDIT

- Run all backend tests.
- Run all frontend tests.
- Run end-to-end tests.
- Inspect actual browser screens.
- Verify every visible control.
- Fix runtime errors.
- Check security.
- Check dependency vulnerabilities.
- Check secret exposure.
- Verify performance.
- Verify startup and shutdown.
- Capture actual screenshots.

### PHASE 11 — FINAL DOCUMENTATION AND COMPLETION

- Complete README.
- Complete architecture documentation.
- Complete lab traceability matrix.
- Complete algorithm guide.
- Complete viva guide.
- Complete demonstration guide.
- Complete verification audit.
- Run final tests.
- Commit verified changes.
- Provide final launch instructions.

Do not wait for approval between ordinary coding phases unless an action requires permission.

Given the deadline, prioritize a working end-to-end application and all mandatory AI algorithms before spending excessive time on decorative polish.

## 26. MANDATORY FINAL ACCEPTANCE CRITERIA

Do not declare RescueRoute complete until the following have been verified.

### Application

- Backend starts successfully.
- Frontend starts successfully.
- Frontend communicates with backend.
- All ten screens are accessible.
- All mandatory visible controls function.
- Application supports normal restart.
- No unresolved critical runtime errors.

### Artificial Intelligence

- All 13 instructional lab topics are implemented.
- BFS works.
- DFS works.
- IDS works.
- UCS works.
- A* works.
- Hill Climbing works.
- Genetic Algorithm works.
- CSP works.
- Actual SWI-Prolog queries work.
- Complex knowledge base works.
- Expert system works.
- Forward chaining works.
- Backward chaining works.
- Intelligent agents operate.

### Simulation

- Vehicles move on the map.
- Vehicles follow actual calculated paths.
- Obstacles affect routing.
- Dynamic replanning works.
- Multiple victims can be represented.
- Multiple vehicles can be represented.
- Valid rescue missions complete.
- Unreachable victims are handled correctly.
- Scenario editor works.
- Scenario saving and loading work.

### Visualization

- Actual search traces are displayed.
- Queue and stack contents are displayed.
- A* g, h, and f values are displayed.
- IDS depth limits are displayed.
- UCS cumulative costs are displayed.
- Hill Climbing improvements are displayed.
- Genetic Algorithm generations are displayed.
- CSP assignments and backtracking are displayed.
- Expert system inference steps are displayed.
- Actual source code is available in the Code Inspector.

### Security

- Inputs are validated.
- Unsafe Prolog queries are rejected.
- Filesystem access is restricted.
- Long-running computations are bounded.
- Local services are not unnecessarily exposed.
- No credentials are committed.
- Security tests pass.

### Academic Documentation

- README is complete.
- Lab traceability matrix is complete.
- Algorithm guide is complete.
- Viva preparation is complete.
- Demonstration guide is complete.
- Completion audit is accurate.

## 27. PROHIBITED DEVELOPMENT SHORTCUTS

Do not:

- Build only a static frontend.
- Use fake algorithm outputs.
- Hardcode search paths.
- Hardcode successful rescue missions.
- Fabricate statistics.
- Simulate Prolog responses without executing Prolog.
- Use JavaScript as a replacement for Python AI implementations.
- Create non-functional buttons.
- Leave mandatory screens as placeholders.
- Claim an algorithm works without testing it.
- Hide errors by suppressing exceptions.
- Remove required features merely to pass tests.
- Compromise security to accelerate development.
- Claim 100% completion without verification.

Do not confuse visually attractive design with genuine functionality.

## 28. FINAL COMPLETION REPORT

When development is finished, provide a clear report containing:

1. Overall project status.
2. Functional modules implemented and verified out of 13.
3. Application screens implemented and verified out of 10.
4. Instructional AI laboratory topics verified out of 13.
5. Demonstration scenarios verified out of 15.
6. Intelligent agents implemented.
7. Backend test results.
8. Frontend test results.
9. End-to-end test results.
10. Security verification results.
11. Actual algorithm benchmark results.
12. Actual optimization results.
13. Application screenshots.
14. Exact startup commands.
15. Frontend URL.
16. Backend URL.
17. API documentation URL.
18. Documentation locations.
19. Git commit hashes.
20. Remaining limitations and unresolved issues.

Separate fully verified, partially verified, and unverified functionality.

If any requirement cannot be completed, explicitly explain the blocker and the remaining work.

## 29. FINAL EXECUTION INSTRUCTION

Begin implementation immediately.

Inspect the current project folder and development environment.

Save this specification in `docs/PROJECT_SPECIFICATION.md`.

Create `AGENTS.md` and `DEVELOPMENT_STATUS.md`.

Then proceed through the complete development roadmap.

Use available coding, terminal, browser, and testing capabilities to implement and verify the actual application.

Do not merely respond with a development plan.

Do not stop after scaffolding.

Do not wait unnecessarily between implementation phases.

The final product must be a professional, visually impressive, secure, runnable, and academically explainable Artificial Intelligence application.

The instructor must be able to examine the actual Python code and observe the corresponding AI algorithms operating visually on the screen.

Build RescueRoute now.
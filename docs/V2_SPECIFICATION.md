# RESCUEROUTE V2 — MAJOR VISUAL, FUNCTIONAL AND USER EXPERIENCE OVERHAUL

## 1. CRITICAL PROJECT FEEDBACK

The initial RescueRoute implementation has been completed, but the current user interface and demonstration experience are unacceptable.

Although the previous completion report claims that all 13 functional modules, 10 screens, 13 instructional labs, and 15 scenarios have been implemented, the application does not communicate its intelligence effectively to a human observer.

The current application looks like a generic administrative dashboard.

The city is represented by small, dark, visually unrecognizable grid cells. Rescue vehicles, victims, buildings, hospitals, incidents, and hazards are difficult to identify.

It is not immediately apparent which AI algorithm is executing, how it works, what decision it makes, or how that decision solves the rescue problem.

The objective was never to create another monitoring dashboard.

The objective is to create an impressive, interactive, visually understandable AI-based disaster rescue simulation.

Your task is to perform a substantial redesign and improvement of the existing RescueRoute project.

Do not simply change colors, fonts, margins, or card styles.

Improve the entire user experience, city rendering, simulation behavior, algorithm visualization, educational presentation, and practical demonstration workflow.

## 2. PRESERVE EXISTING FUNCTIONALITY

Before making changes:

- Inspect the existing repository.
- Review the actual Python algorithms.
- Review the simulation engine.
- Review all ten screens.
- Review the existing API contracts.
- Review the current PixiJS implementation.
- Review the current automated tests.
- Review the AI lab traceability matrix.
- Review the completion audit.
- Inspect the application in an actual browser.

Create a local Git checkpoint before major changes.

Preserve all working backend algorithms and security controls.

Do not unnecessarily rewrite verified Python implementations.

Do not remove existing features.

Do not replace genuine algorithms with animations or hardcoded results.

The redesign must maintain all 13 instructional AI laboratory topics.

## 3. NEW PRODUCT VISION

Transform RescueRoute into an interactive AI disaster rescue strategy simulator.

Take visual inspiration from:

- Emergency rescue strategy games.
- Detailed top-down city simulation games.
- Emergency dispatch simulators.
- Interactive algorithm visualizers.
- Modern geographical simulation applications.

The application should combine the visual clarity of a city strategy game with the academic correctness of an Artificial Intelligence laboratory.

The city must be the primary focus.

The dashboard must support the simulation, not dominate it.

A person unfamiliar with the project should understand its purpose within ten seconds of opening the application.

## 4. REAL PROBLEM STATEMENT

The application demonstrates how intelligent search, optimization, resource allocation, and logical reasoning can improve simulated disaster response.

During a disaster:

- Roads may become blocked.
- Some routes may become dangerous.
- Multiple victims may require assistance.
- Rescue vehicles may have different capabilities.
- Available resources may be limited.
- The shortest route may not be the safest or cheapest route.
- Conditions may change after a vehicle has been dispatched.

RescueRoute must visually demonstrate how AI addresses these problems.

Every major AI module must answer a practical rescue-related question.

The application remains an educational simulator and must not claim real-world emergency response effectiveness.

## 5. COMPLETE CITY RENDERING REDESIGN

The current small dark grid is unacceptable as the default city presentation.

Rebuild the PixiJS rendering layer to create a detailed, recognizable, colorful, top-down 2D city.

Use original SVG assets, procedural graphics, or appropriately licensed local assets.

Do not depend on external image URLs.

Create a cohesive city environment containing:

### Roads

- Recognizable asphalt roads.
- Road lane markings.
- Intersections.
- Pedestrian crossings.
- Roadside pavement.
- Curved or visually connected route segments where compatible with the grid.
- Road barriers.
- Congestion indicators.
- Damaged road textures.

### Buildings

Create visually distinguishable building types:

- Residential houses.
- Apartment buildings.
- Commercial buildings.
- Hospitals.
- Fire stations.
- Rescue centers.
- Schools or public buildings.
- Warehouses.

Buildings should have recognizable roofs, windows, shadows, entrances, and different visual shapes.

Do not represent every building using the same small blue rectangle.

### Environment

Include:

- Green parks.
- Trees.
- Grass.
- Water.
- Bridges where supported.
- Sidewalks.
- Parking areas.
- Open spaces.

### Rescue Vehicles

Create recognizable top-down vehicle sprites for:

- Ambulances.
- Fire trucks.
- Rescue vans.

Vehicles must have:

- Distinctive shapes.
- Emergency markings.
- Appropriate colors.
- Animated emergency lights.
- Directional rotation.
- Smooth movement.
- Visible identifiers.
- Selection indicators.
- Status labels.

An ambulance must look like an ambulance, not a cyan square.

### Victims

Create recognizable human or emergency-person markers.

Include:

- Victim identifier.
- Simulated severity.
- Rescue status.
- Pulsing location marker for pending victims.
- Clear rescued-state indicator.

Victims must be easily distinguishable from vehicles and hazards.

### Disaster Effects

Implement visually recognizable effects:

- Animated fire.
- Smoke.
- Flooded areas.
- Collapsed buildings.
- Road barricades.
- Damaged roads.
- Danger-zone overlays.

All disaster effects must correspond to actual simulation state.

Decorative animation must never misrepresent traversability or algorithm decisions.

## 6. MAP SIZE AND PRESENTATION

The map currently occupies too little useful screen space.

Redesign the application around a large simulation viewport.

Requirements:

- The map should occupy approximately 65–80% of the primary simulation workspace.
- Eliminate unnecessary blank margins.
- Automatically fit the city to the viewport.
- Provide smooth zoom and pan.
- Support fullscreen simulation mode.
- Support fit-to-map controls.
- Keep the selected vehicle and victim easy to identify.
- Provide a follow-vehicle camera mode.
- Support map labels and tooltips.
- Provide a minimap for larger scenarios where useful.

Maintain two distinct visualization modes.

### City Mode

The default mode.

Display a detailed illustrated city with recognizable roads, buildings, vehicles, victims, and disaster effects.

Hide unnecessary grid lines.

### Algorithm Grid Mode

The educational mode.

Display:

- Grid coordinates.
- Traversable cells.
- Blocked cells.
- Terrain weights.
- Current node.
- Frontier.
- Visited nodes.
- Final route.
- Algorithm values.

Both modes must represent the same underlying Python environment.

Switching modes must not alter algorithm results.

## 7. NEW DESIGN SYSTEM

The current dark-on-dark map and repetitive dashboard cards make the application difficult to understand.

Retain RescueRoute branding but redesign the visual hierarchy.

Use:

- Deep navy for application navigation.
- Racing Orange for branding and primary controls.
- Light, natural, colorful city graphics.
- Clearly contrasting map overlays.
- Readable typography.
- Large recognizable controls.
- Consistent spacing.
- Clear visual grouping.

The city should be substantially brighter than the surrounding application shell.

Do not make the entire interface dark navy.

Use semantic colors:

- Orange: active rescue route.
- Cyan or blue: explored nodes.
- Purple: search frontier.
- Yellow: current node.
- Red: dangerous or blocked area.
- Green: completed rescue.
- White or light gray: ambulance body.

Use labels, icons, patterns, and shapes in addition to color.

Make the application visually clear on a MacBook Air display without requiring browser zoom adjustments.

## 8. REDESIGN THE HOME SCREEN

Replace the generic Command Center as the primary opening experience with an interactive mission launcher.

The opening screen should immediately explain:

**RescueRoute — Intelligent Disaster Rescue Simulator**

Provide a prominent interactive city preview.

Provide three primary actions:

1. Start Rescue Mission.
2. Explore AI Algorithms.
3. Create Custom Disaster Scenario.

Provide visually attractive scenario cards:

- Basic Ambulance Rescue.
- Blocked Road Emergency.
- Urban Fire.
- Earthquake Response.
- Multiple Victim Rescue.
- Intelligent Resource Allocation.
- Complete Disaster Mission.

Each card should include:

- Scenario illustration.
- Short problem statement.
- AI algorithms demonstrated.
- Difficulty.
- Start button.

Retain operational statistics as secondary information.

Do not open the application in a previously completed mission by default.

Start with a fresh, ready-to-run scenario or provide a clear resume option.

## 9. REDESIGN LIVE RESCUE SIMULATION

This must become the flagship application screen.

### Top Toolbar

Display:

- Mission name.
- Current mission objective.
- Selected AI algorithm.
- Current algorithm execution state.
- Simulation status.
- Reset.
- Fullscreen.

### Main Workspace

Display the large interactive city.

The user must see:

- Rescue vehicle.
- Victim.
- Destination.
- Obstacles.
- Search expansion.
- Calculated route.
- Vehicle movement.
- Rescue completion.

### Algorithm Selection

Replace the basic native dropdown as the primary algorithm selector.

Create prominent algorithm selection buttons or cards:

- BFS — Shortest Unweighted Path.
- DFS — Deep Route Exploration.
- IDS — Progressive Depth Search.
- UCS — Minimum-Cost Route.
- A* — Heuristic-Guided Navigation.

The active algorithm must always be clearly visible.

### Simulation Timeline

Provide a clearly understandable mission sequence:

1. Victim identified.
2. Rescue vehicle selected.
3. AI algorithm started.
4. Search exploration.
5. Route discovered.
6. Vehicle dispatched.
7. Victim reached.
8. Victim rescued.
9. Mission completed.

Highlight the current stage.

### Simulation Controls

Provide prominent controls:

- Run AI.
- Start Mission.
- Pause.
- Resume.
- Next Step.
- Restart.
- Reset.
- Animation Speed.

Make the distinction between algorithm execution and vehicle movement clear.

### Interactive Environment

Allow the user to click the map to:

- Place a victim.
- Move the starting position.
- Add a roadblock.
- Introduce a fire.
- Change terrain cost.
- Select a rescue vehicle.

Do not require users to manually enter grid coordinates for common interactions.

Coordinate inputs may remain as an advanced option.

## 10. VISUALIZE THE ALGORITHM BEFORE VEHICLE MOVEMENT

The current implementation does not clearly communicate what the algorithm is doing.

Implement an educational execution sequence:

### Stage 1 — Problem Setup

Highlight:

- Starting location.
- Goal location.
- Obstacles.
- Available roads.
- Relevant terrain costs.

### Stage 2 — AI Search

Animate actual Python-generated trace events.

Show:

- Current node.
- Frontier.
- Visited nodes.
- Candidate neighbors.
- Rejected neighbors.
- Backtracking.
- Algorithm-specific values.

### Stage 3 — Route Discovery

Highlight the complete calculated path.

Display:

- Number of movements.
- Total cost.
- Nodes expanded.
- Execution time.

### Stage 4 — Vehicle Dispatch

Animate the rescue vehicle following the actual calculated route.

### Stage 5 — Rescue Completion

Display:

- Arrival at victim.
- Simulated pickup.
- Hospital delivery where appropriate.
- Mission completion.

The user must be able to pause at any stage.

Do not make algorithm exploration happen so quickly that it becomes invisible.

Provide a dedicated presentation-speed mode.

## 11. DEDICATED ALGORITHM DEMONSTRATIONS

Create visually distinct demonstrations for every algorithm.

### BFS

Show:

- A visible expanding search wave.
- FIFO queue.
- Current search level.
- Neighbor discovery.
- Shortest unweighted path.

Provide a live explanation:

"BFS explores nearby road cells first, then gradually searches farther from the ambulance."

### DFS

Show:

- A deep search branch.
- Stack.
- Dead ends.
- Backtracking animation.
- Alternative branches.
- Final path.

Provide a live explanation:

"DFS follows one possible route deeply before returning to explore another branch."

### IDS

Show:

- Current depth limit.
- Depth-zero search.
- Depth-one search.
- Increasing depth limits.
- Cutoff events.
- Restarting exploration.
- Goal discovery.

Use small demonstration maps where each iteration can be understood easily.

### UCS

Show:

- Terrain movement costs directly on the map.
- Priority queue.
- Cumulative cost.
- Expensive short routes.
- Cheaper longer routes.
- Final minimum-cost path.

### A*

Show:

- Current node.
- Candidate neighboring nodes.
- g(n).
- h(n).
- f(n).
- Priority queue.
- Heuristic-guided exploration.
- Final optimal route under supported assumptions.

Display actual values from Python.

For every selected node, explain why it was expanded.

Do not display generic static descriptions as if they were actual execution decisions.

## 12. ALGORITHM COMPARISON ARENA REDESIGN

Make this screen visually impressive and educational.

Allow selection of two or three algorithms.

Display identical city maps side by side.

Example:

BFS | UCS | A*

Each map must show:

- Identical starting location.
- Identical goal.
- Identical obstacles.
- Identical terrain.
- Independent algorithm exploration.
- Actual final route.

Provide synchronized playback controls.

Show live counters for:

- Nodes expanded.
- Current frontier.
- Path length.
- Path cost.
- Execution time.

At completion, explain the actual differences.

Example:

"BFS selected fewer movements but encountered expensive terrain. UCS and A* selected a longer route with a lower total movement cost."

Generate explanations from actual results.

Do not assume A* always explores fewer nodes.

## 13. RESCUE OPTIMIZATION REDESIGN

Hill Climbing and Genetic Algorithm must solve a visible multi-victim rescue planning problem.

Display a city with multiple numbered victims.

Show the rescue vehicle's initial visiting sequence.

Draw the initial route.

### Hill Climbing

Animate:

- Initial victim sequence.
- Two selected victims.
- Swapped sequence.
- Candidate route.
- Candidate cost.
- Accepted or rejected improvement.
- Updated route.
- Local optimum.

Provide a side-by-side before-and-after route comparison.

### Genetic Algorithm

Create an interactive evolutionary visualization.

Show:

- Population.
- Individual chromosomes.
- Fitness values.
- Parent selection.
- Crossover.
- Mutation.
- Survivor selection.
- New generation.
- Best chromosome.
- Best route.

Use colored victim tokens representing actual chromosome values.

The user must be able to visually understand how two parent chromosomes produce a child.

Show real intermediate data from the Python implementation.

Include a convergence chart as supporting information, not as the entire demonstration.

## 14. CSP RESOURCE ALLOCATION REDESIGN

Present CSP as an actual emergency dispatch problem.

Display:

- Several victims.
- Several rescue vehicles.
- Vehicle capabilities.
- Required rescue equipment.
- Vehicle capacity.
- Victim accessibility.

Use a visual assignment board.

Animate:

- Variable selection.
- Domain selection.
- Candidate vehicle assignment.
- Constraint checking.
- Rejected assignment.
- Backtracking.
- Successful assignment.

Example:

A nearby ambulance cannot be assigned to a victim requiring fire rescue equipment.

Show the invalid assignment in red.

Explain the violated constraint.

Then show the solver selecting a compatible rescue vehicle.

The final assignment must be generated by the real Python CSP solver.

## 15. PROLOG KNOWLEDGE BASE REDESIGN

Do not present Prolog as only a text editor and query output.

Create an interactive rescue knowledge environment.

Display visual entities:

- Vehicles.
- Victims.
- Hospitals.
- Equipment.
- Roads.
- Hazard zones.

Connect entities using actual logical relationships.

When a query executes:

- Highlight relevant facts.
- Highlight relevant rules.
- Display variable bindings.
- Display matching relationships.
- Show multiple solutions where applicable.

Provide simple predefined questions:

- Which vehicles can rescue this victim?
- Which hospitals are available?
- Which locations are reachable?
- Which vehicles have the required equipment?

Show the corresponding actual Prolog query.

All results must come from genuine SWI-Prolog execution.

Maintain existing query security restrictions.

## 16. EXPERT SYSTEM REDESIGN

Create an interactive intelligent rescue advisor.

The user selects a victim or emergency incident.

Display:

- Known facts.
- Current conditions.
- Applicable rules.
- Fired rules.
- Derived conclusions.
- Recommended action.

Visualize forward chaining as a progression from facts to conclusions.

Visualize backward chaining as a goal connected to supporting subgoals and facts.

Use a readable inference tree.

Provide a "Why this decision?" button.

The explanation must correspond to actual inference events.

Do not use an LLM or hardcoded recommendations as a replacement for the expert system.

## 17. INTEGRATED REAL PROBLEM DEMONSTRATION

Create one flagship scenario called:

"Central City Disaster Response"

The scenario should contain:

- A detailed city.
- Multiple victims.
- Multiple rescue vehicles.
- At least one hospital.
- A fire incident.
- A blocked road.
- A damaged road.
- Different vehicle capabilities.

The mission must visibly demonstrate:

1. An incident is identified.
2. The expert system determines simulated rescue requirements.
3. CSP assigns eligible vehicles.
4. The selected search algorithm calculates routes.
5. Vehicles move through the city.
6. A new roadblock appears or is introduced by the user.
7. The affected vehicle stops safely.
8. The AI recalculates its route.
9. The vehicle follows the new route.
10. Victims are rescued.
11. Mission results are displayed.

Provide a visible explanation at every stage.

Ensure this integrated scenario is genuinely connected to the existing backend engines.

Do not use a prerecorded animation.

## 18. ADD GUIDED DEMONSTRATION MODE

Create a dedicated guided mode for university presentation.

The instructor should not need to understand the entire application navigation.

Provide a guided sequence:

- Introduction to the rescue problem.
- BFS demonstration.
- DFS demonstration.
- IDS demonstration.
- UCS demonstration.
- A* demonstration.
- Hill Climbing demonstration.
- Genetic Algorithm demonstration.
- CSP demonstration.
- Prolog demonstration.
- Expert system demonstration.
- Complete integrated rescue mission.

For each demonstration, provide:

- Problem statement.
- Algorithm name.
- Why this algorithm is used.
- Run button.
- Actual visualization.
- Actual result.
- Simple explanation.
- View Python Code button.
- Next Demonstration button.

Use existing screens and components where possible.

Do not create duplicate backend implementations.

## 19. IMPROVE THE AI CODE INSPECTOR

Preserve the existing Code Inspector but make it easily accessible.

Provide a prominent "View Python Code" action during every demonstration.

Display:

- Actual Python source file.
- Relevant function.
- Current execution stage.
- Relevant highlighted source section.
- Actual runtime variables.
- Queue, stack, or priority queue.
- Human-readable explanation.

Allow the instructor to switch between:

- Visual Simulation.
- Python Code.
- Execution Trace.
- Algorithm Explanation.

Where screen space permits, support a split view showing the simulation and source code simultaneously.

Do not overwhelm the default simulation screen with source code or technical logs.

## 20. IMPROVE ALL TEN EXISTING SCREENS

Redesign and verify:

1. Command Center / Mission Launcher.
2. Live Rescue Simulation.
3. Search Algorithm Laboratory.
4. Algorithm Comparison Arena.
5. Rescue Optimization.
6. Resource Allocation.
7. Knowledge Base.
8. Expert System.
9. Mission Analytics.
10. Scenario Editor.

Maintain consistent navigation.

The first eight screens must prioritize interaction and visual understanding.

Mission Analytics may use a conventional dashboard layout because reporting is its actual purpose.

The Scenario Editor must provide a graphical map-editing experience.

## 21. FIX USABILITY PROBLEMS

Audit and fix:

- Tiny map rendering.
- Excessive empty space.
- Low contrast.
- Unrecognizable map objects.
- Small vehicle markers.
- Confusing controls.
- Generic dropdowns.
- Unclear algorithm selection.
- Completed mission on initial launch.
- Missing visual explanations.
- Unclear disabled buttons.
- Unclear simulation states.
- Excessive technical terminology.
- Important features hidden below the fold.
- Poor visibility of execution progress.

Every disabled control must have a meaningful reason.

Every loading state must be understandable.

Every error must provide a clear recovery action.

## 22. PERFORMANCE AND SECURITY

Maintain all existing security controls.

Do not introduce unrestricted Prolog execution.

Do not expose arbitrary filesystem access.

Do not weaken validation.

Do not expose services publicly.

Do not introduce external paid services.

Do not introduce unnecessary dependencies.

Optimize rendering for MacBook Air M1 with 16 GB RAM.

Use efficient PixiJS sprites, containers, textures, and rendering updates.

Use smooth interpolation for vehicle movement while keeping Python authoritative.

Avoid blocking the application during algorithm execution.

Bound animation playback and trace storage.

## 23. MANDATORY BROWSER VISUAL AUDIT

Do not declare the redesign complete based only on passing automated tests.

Open the actual application in Chrome.

Inspect every screen at approximately:

- 1440 × 900.
- 1280 × 800.

Capture screenshots before and after improvements.

Inspect the city visually.

Confirm that:

- Ambulances look recognizable.
- Fire trucks look recognizable.
- Hospitals look recognizable.
- Victims are clearly visible.
- Fires are clearly visible.
- Roadblocks are clearly visible.
- The map occupies substantial screen space.
- The active algorithm is immediately identifiable.
- Search exploration is clearly visible.
- Vehicle movement is visible.
- Algorithm results are understandable.

If the interface still resembles a generic dark administrative dashboard with tiny grid cells, continue improving it.

## 24. FUNCTIONAL REGRESSION TESTING

After redesigning the application:

- Run all existing backend tests.
- Run all frontend tests.
- Run all Playwright tests.
- Update tests for changed interfaces.
- Add tests for new interactions.
- Verify every algorithm.
- Verify actual Python execution traces.
- Verify all 15 demonstration scenarios.
- Verify all 13 instructional lab topics.
- Verify dynamic replanning.
- Verify Prolog integration.
- Verify expert system reasoning.
- Verify scenario editing.
- Verify mission reset.
- Verify startup and shutdown.
- Verify offline execution.
- Verify security checks.

Do not remove tests merely because the redesigned UI has changed.

Adapt tests to the new interface while preserving their original behavioral assertions.

## 25. ACADEMIC COVERAGE REQUIREMENT

Preserve and verify every instructional topic from the CSC 462 Artificial Intelligence Lab Manual:

- Lab 01: Python Revision.
- Lab 02: Python Collections.
- Lab 03: Breadth First Search.
- Lab 04: Depth First Search.
- Lab 05: Iterative Deepening Search.
- Lab 06: Uniform Cost Search.
- Lab 07: A*.
- Lab 08: Hill Climbing.
- Lab 10: Genetic Algorithm.
- Lab 11: Constraint Satisfaction Problem.
- Lab 12: Introduction to Prolog.
- Lab 13: Complex Knowledge Base.
- Lab 14: Expert Systems.

Also preserve intelligent agents, First Order Logic, logical inference, forward chaining, and backward chaining.

Update the AI lab traceability matrix with the improved visual demonstration for each topic.

## 26. FINAL ACCEPTANCE CRITERIA

The redesign is successful only if:

1. The city looks like a recognizable city rather than a collection of dark grid cells.
2. Rescue vehicles are recognizable and visibly move.
3. Victims and hazards are immediately understandable.
4. The currently executing AI algorithm is always clearly visible.
5. Search algorithms visibly demonstrate their different exploration behavior.
6. The teacher can observe actual algorithm decisions.
7. The user can interact directly with the map.
8. The application opens with a fresh demonstration-ready experience.
9. The optimization algorithms show their actual intermediate operations.
10. CSP visibly demonstrates constraints and backtracking.
11. Prolog executes genuine logical queries.
12. Expert system decisions are explained.
13. All existing backend functionality remains operational.
14. All required AI lab concepts remain implemented.
15. Automated regression tests pass.
16. The application remains secure and runnable locally.
17. The overall experience feels like an intelligent rescue simulator, not an administrative dashboard.

## 27. FINAL HANDOFF

Provide:

- Summary of major improvements.
- Before-and-after screenshots.
- Updated screenshots of all ten screens.
- Evidence of animated rescue vehicle movement.
- Evidence of actual algorithm visualization.
- Updated test results.
- Updated security verification.
- Updated AI lab traceability matrix.
- Updated completion audit.
- Updated demonstration guide.
- Known limitations.
- Exact launch commands.
- Final local Git commit.

Keep the application running locally.

Do not push to a remote repository without explicit authorization.

## 28. EXECUTION PRIORITY

The submission deadline is close.

Prioritize development in this order:

1. Detailed city rendering and recognizable assets.
2. Large simulation viewport.
3. Clear algorithm selection and animated search.
4. Visible rescue vehicle movement.
5. Interactive map controls.
6. Algorithm Comparison Arena.
7. Optimization, CSP, and reasoning visualizations.
8. Guided university demonstration mode.
9. Regression testing and security verification.
10. Final visual polish and documentation.

Do not spend excessive time rebuilding already verified backend functionality.

Begin the actual redesign immediately.

The goal is not another attractive dashboard.

The goal is a genuinely interactive, visually impressive, academically explainable AI rescue simulation that demonstrates how classical artificial intelligence solves a practical problem.

Implement RescueRoute V2 now.
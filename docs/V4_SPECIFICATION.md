# RESCUEROUTE AI V4 — REAL-WORLD GEOSPATIAL EMERGENCY RESPONSE SYSTEM

## 1. CRITICAL CHANGE OF PROJECT DIRECTION

The previous RescueRoute implementations are not acceptable.

The user explicitly rejects:

- Artificial city grids.
- Cartoon buildings.
- Toy-like ambulances.
- Sticker-based environments.
- Miniature maps.
- Generic administrative dashboards.
- Artificial 3D cities.
- Decorative animations without meaningful intelligence.
- Repetitive dashboard cards.
- Technical interfaces that do not clearly demonstrate practical problem solving.

Do not attempt another cosmetic redesign of the existing artificial city.

The project must now become a real-world geographical AI emergency response and decision-support system.

Use actual geographical information, actual roads, actual road intersections, actual hospital locations, and realistic emergency response scenarios.

The geographical environment must represent real places.

The application must clearly demonstrate how classical Artificial Intelligence algorithms solve practical emergency response problems.

## 2. PROJECT IDENTITY

Project name: RescueRoute AI

Full title: RescueRoute AI — Intelligent Emergency Response and Geospatial Decision Support System

University: COMSATS University Islamabad

Developer: Muhammad Haseeb Akhtar

Registration number: SP25-BSE-024

Academic reference: CSC 462 Artificial Intelligence Lab Manual SP22 V3.1

Primary programming language: Python

Primary geographical region: Islamabad and Rawalpindi, Pakistan.

The application is an educational emergency response decision-support prototype using real geographical data and simulated emergency operations.

Never claim to be connected to actual emergency services unless an authorized integration genuinely exists.

## 3. PRESERVE EXISTING WORK

Inspect the entire existing RescueRoute repository.

Review:

- Python algorithms.
- FastAPI backend.
- Existing simulation engine.
- Existing Prolog knowledge base.
- Expert system.
- CSP solver.
- Optimization algorithms.
- Existing frontend.
- API contracts.
- Automated tests.
- AI lab traceability documentation.
- Completion audit.

Create a Git checkpoint before making major changes.

Preserve working AI algorithms and security controls wherever possible.

Refactor the existing algorithms to support actual road-network graphs rather than artificial grid coordinates.

Do not unnecessarily discard verified Python implementations.

The entire frontend may be reconstructed.

The previous artificial city rendering must no longer be the primary application experience.

## 4. NEW TECHNOLOGY STACK

### Frontend

- React.
- TypeScript.
- Vite.
- MapLibre GL JS.
- GeoJSON.
- Tailwind CSS.
- Motion.
- Lucide React.
- Turf.js for geographical presentation utilities.
- React Flow for logical inference visualization where useful.
- Recharts for actual experimental results where useful.

### Backend

- Python.
- FastAPI.
- Pydantic.
- WebSockets.
- SQLite.
- OSMnx for acquiring and preparing geographical data.
- Standard Python collections.
- Heapq.
- Math.
- Random.
- Dataclasses.
- Pytest.

### Knowledge and reasoning

- SWI-Prolog.
- Existing Prolog rules.
- Python forward chaining.
- Python backward chaining.
- Existing expert system architecture.

### Geographical data

- OpenStreetMap.
- Overpass API.
- Actual geographical coordinates.
- Real road-network topology.
- Hospital and emergency facility locations.
- Locally cached geographical datasets.

Do not use NetworkX or OSMnx routing functions as replacements for the manually implemented instructional AI algorithms.

OSMnx may be used for data acquisition and graph preparation only.

Do not require Docker, Kubernetes, AWS, paid APIs, or external AI services.

## 5. REAL GEOGRAPHICAL DATA ACQUISITION

Acquire an appropriate geographical road network covering Islamabad.

Begin with a bounded area around:

- COMSATS University Islamabad.
- Park Road.
- Chak Shahzad.
- Tarlai.
- Nearby hospitals.
- Relevant surrounding roads.

Expand the geographical coverage if performance permits.

Retrieve actual geographical features:

- Road segments.
- Road intersections.
- Road geometry.
- Road direction.
- One-way restrictions.
- Road classifications.
- Road lengths.
- Available speed-limit information.
- Hospitals.
- Clinics.
- Fire stations where available.
- Emergency facilities where available.

Do not invent geographical facility information.

If facility information is unavailable, clearly distinguish user-defined simulation facilities from real mapped facilities.

Maintain proper OpenStreetMap attribution.

Comply with tile provider and geographical data usage policies.

Do not perform excessive requests against public Overpass servers.

Cache acquired geographical data locally.

Record:

- Data source.
- Acquisition date.
- Geographical bounds.
- Number of nodes.
- Number of edges.
- Dataset limitations.

Provide a reproducible geographical data preparation script.

## 6. OFFLINE DEMONSTRATION REQUIREMENT

The university demonstration must not depend entirely on internet availability.

Prepare a locally cached road network and facility dataset.

Provide a local geographical vector-map fallback using permitted cached or locally generated geographical assets.

Do not bulk-download public OpenStreetMap tiles in violation of provider policies.

The offline fallback must display actual geographical road geometry, not an artificial grid.

All Python algorithms, emergency scenarios, route visualization, optimization, CSP, Prolog, and expert system functionality must work offline after initial setup.

Clearly distinguish:

- Online basemap availability.
- Offline geographical data availability.
- Backend connection status.

Test the application with internet connectivity disabled.

## 7. REAL ROAD NETWORK REPRESENTATION

Represent the actual road network as a directed weighted graph.

Each node should contain:

- Unique geographical node identifier.
- Latitude.
- Longitude.
- Connected road information.

Each edge should contain:

- Starting node.
- Ending node.
- Actual road geometry.
- Road length in meters.
- Estimated travel time.
- Road classification.
- Direction restrictions.
- Traversability.
- Simulated hazard penalty.
- Simulated closure status.

Support parallel road edges where present.

Preserve actual geographical road geometry.

Ensure route reconstruction identifies the correct road segments.

Respect one-way road restrictions.

Provide clear handling of disconnected road networks.

Do not use a rectangular grid as the underlying geographical model.

## 8. COMPLETELY RECONSTRUCT THE FRONTEND

Remove the existing dashboard-first design.

Create a professional geographical application inspired by modern GIS platforms, navigation software, emergency operations systems, and real-time fleet tracking platforms.

The default interface should contain:

- A compact application header.
- A nearly full-screen geographical map.
- A search or location selection control.
- Contextual mission controls.
- A collapsible AI decision panel.
- A compact simulation timeline.
- A clearly visible current operation indicator.

The map should occupy approximately 75–90% of the primary workspace.

Do not place the map inside a small dashboard card.

Do not use a permanent oversized sidebar.

Do not surround the map with repetitive statistics cards.

Use a clean professional visual identity.

Preferred design:

- White or neutral application surfaces.
- Dark navy typography.
- Restrained Racing Orange branding.
- Professional geographical map colors.
- Blue route lines.
- Red emergency locations.
- Clearly readable labels.
- Minimal unnecessary decoration.

Use custom, polished interface components rather than generic dashboard templates.

## 9. MAIN APPLICATION EXPERIENCE

When the application opens, display the actual Islamabad geographical map.

Show:

- Real roads.
- Real place names where available.
- Actual hospital locations.
- Available demonstration regions.
- A clear mission creation action.

Provide three primary actions:

1. Create Emergency.
2. Run AI Demonstration.
3. Compare AI Algorithms.

Allow the user to select an emergency location directly on the map.

Allow selection of a real hospital or another geographical destination.

Allow creation of simulated rescue vehicles at geographical positions.

Snap selected positions to valid road-network locations.

Clearly explain when a position cannot be reached by the road network.

Do not start the application with a completed mission.

## 10. REALISTIC EMERGENCY CREATION

Allow the user to create a simulated emergency at an actual geographical location.

Supported emergency categories:

- Road accident.
- Medical emergency.
- Building fire.
- Flood-related road closure.
- Multiple-location emergency.
- Road infrastructure disruption.

Allow the user to configure:

- Emergency location.
- Simulated severity.
- Required vehicle type.
- Required equipment.
- Number of simulated victims.
- Available rescue resources.
- Road closures.

Display emergencies directly on the geographical map.

Use professional geographical markers.

Do not use cartoon characters, flames, buildings, or stickers.

All emergency conditions must be explicitly identified as simulated.

## 11. INTELLIGENT ROUTE PLANNING

Implement the following algorithms manually in Python using the actual geographical road network.

### Breadth First Search

Use a FIFO queue.

Explore connected road intersections level by level.

Find a route with the minimum number of graph edges.

Clearly explain that minimum graph edges does not necessarily mean minimum geographical distance.

Visualize actual explored road segments and frontier nodes.

### Depth First Search

Use a stack or recursion.

Explore connected road segments deeply.

Demonstrate backtracking and alternative branches.

Do not claim that DFS finds the shortest geographical route.

### Iterative Deepening Search

Use depth-limited DFS with progressively increasing depth limits.

Demonstrate IDS using bounded real-world road-network subsets.

Display current depth, cutoff events, and repeated exploration.

Apply strict computational limits.

### Uniform Cost Search

Use a priority queue.

Find the minimum-cost route using the selected cost objective.

Support:

- Road distance.
- Estimated travel time.
- Configured hazard-adjusted travel cost.

Use nonnegative costs.

Display cumulative cost and actual explored road segments.

### A* Search

Use actual accumulated route cost and a suitable geographical heuristic.

For distance-based routing, use straight-line geographical distance calculated using the Haversine formula or another appropriate geographical distance method.

For time-based routing, derive a valid lower-bound heuristic using a documented maximum supported travel speed.

Ensure the heuristic remains admissible under the supported cost model.

Display:

- Current geographical node.
- g(n).
- h(n).
- f(n).
- Explored roads.
- Candidate road segments.
- Final route.

Verify A* optimal cost against UCS under the supported assumptions.

Do not reuse Manhattan distance blindly on geographical road networks.

## 12. MAKE AI SEARCH VISIBLE ON THE ACTUAL MAP

This is a critical requirement.

When an algorithm runs, animate its actual execution trace on the geographical map.

Use:

- Blue road segments for explored edges.
- Purple for frontier edges.
- Yellow for the current search operation.
- Orange or strong blue for the final selected route.
- Red for closed or rejected roads.

Display actual geographical search expansion.

Do not simply show a completed route immediately.

Provide:

- Run Algorithm.
- Pause.
- Resume.
- Next Step.
- Previous Step.
- Restart.
- Playback Speed.
- Fullscreen.

Allow the user to observe the algorithm searching real roads.

Use bounded traces and efficient map layers.

Separate algorithm computation time from visualization playback time.

For large graphs, use clearly documented visualization sampling without misrepresenting the actual algorithm results.

## 13. LIVE AI DECISION EXPLANATION

Implement a contextual live explanation panel.

It must explain actual backend operations in simple English.

Example messages:

- Emergency created near the selected location.
- Searching for suitable rescue resources.
- The closest vehicle is unavailable.
- CSP rejected a vehicle because required equipment is missing.
- A* is evaluating the next road intersection.
- The selected road has a lower estimated total cost.
- A road closure has invalidated the current route.
- Calculating an alternative route.
- Rescue vehicle has reached the emergency location.

Generate messages from genuine backend events.

Do not hardcode successful outcomes.

Do not use an LLM.

Display the currently active AI algorithm prominently.

The instructor must always know what AI concept is operating.

## 14. SIMULATED REAL-TIME RESCUE VEHICLE TRACKING

Implement GPS-style rescue vehicle movement along actual geographical road geometry.

The vehicle position must update continuously during playback.

Use WebSockets to communicate authoritative Python simulation state.

Support:

- Vehicle dispatch.
- Route following.
- Current geographical position.
- Direction of movement.
- Estimated remaining distance.
- Estimated remaining travel time.
- Vehicle status.
- Follow-vehicle camera.
- Arrival detection.
- Simulated victim pickup.
- Hospital transport.

Use professional navigation-style vehicle markers.

Do not use cartoon vehicle graphics.

Do not claim that simulated vehicle positions are actual ambulance GPS data.

Label the interface clearly as simulation mode.

## 15. DYNAMIC ROAD CLOSURE AND REPLANNING

Allow the user to click a real road segment and close it.

Display the closure directly on the map.

If a dispatched vehicle's route contains that road:

1. Detect the invalid route.
2. Stop or safely update the simulated vehicle.
3. Explain the reason for replanning.
4. Run the selected AI search algorithm again.
5. Display the previous route.
6. Display the alternative route.
7. Show the change in distance and estimated travel time.
8. Continue simulated vehicle movement.

Handle cases where no alternative route exists.

This feature must work during an active mission.

It must not require restarting the entire application.

## 16. HOSPITAL AND RESOURCE DISCOVERY

Display real hospital locations obtained from geographical data.

Provide:

- Facility name.
- Geographical location.
- Road-network accessibility.
- Estimated route distance.
- Estimated travel time.
- Source information.

Where hospital capacity, equipment, or availability is not available from verified sources, use explicitly labeled simulation parameters.

Do not invent real hospital bed availability.

Do not claim access to live hospital systems.

Allow the user to modify simulated hospital capacity and availability for educational scenarios.

## 17. CSP-BASED EMERGENCY RESOURCE ALLOCATION

Implement a genuine Python CSP solver using actual geographical positions and simulated rescue resources.

Variables:

Emergency incidents requiring resources.

Domains:

Available compatible rescue vehicles.

Constraints:

- Vehicle availability.
- Required equipment.
- Vehicle type.
- Capacity.
- Road-network reachability.
- Maximum mission cost.
- Simulated hospital capacity where applicable.

Implement:

- Backtracking.
- Constraint checking.
- Forward checking.
- Minimum Remaining Values.
- Unsatisfiable problem handling.

Visualize rejected and accepted vehicle assignments on the map.

Example:

A geographically closer ambulance cannot be selected because it lacks the required rescue equipment.

The solver must identify another eligible vehicle if one exists.

Explain the actual constraint violation.

## 18. MULTI-EMERGENCY ROUTE OPTIMIZATION

Create a geographical scenario containing several emergency locations.

Use actual road-network travel costs between these locations.

### Hill Climbing

Implement:

- Initial visiting sequence.
- Neighbor generation.
- Swap operations.
- Objective evaluation.
- Accepted improvements.
- Local optimum detection.

Display the original and improved routes on the real map.

Show actual distance or cost reduction.

### Genetic Algorithm

Implement:

- Chromosome encoding.
- Population initialization.
- Fitness evaluation.
- Parent selection.
- Crossover.
- Mutation.
- Survivor selection.
- Elitism.
- Termination.

Use permutations of actual geographical emergency locations.

Visualize candidate routes and the best route across generations.

Show actual chromosomes and fitness values.

Use cached pairwise road-network costs to avoid unnecessary repeated computations.

Handle unreachable locations.

Do not guarantee improvements that have not been measured.

## 19. REAL-WORLD KNOWLEDGE BASE

Extend the existing SWI-Prolog knowledge base.

Represent:

- Real geographical facility identifiers.
- Road connectivity.
- Emergency locations.
- Simulated vehicle capabilities.
- Simulated equipment.
- Rescue requirements.
- Hospital eligibility.
- Resource availability.
- Hazard relationships.

Implement:

- Facts.
- Rules.
- Predicates.
- Queries.
- Unification.
- Recursive relationships.
- Backtracking.
- Multiple solutions.

Execute genuine SWI-Prolog queries.

Preserve existing security restrictions.

Do not expose unrestricted Prolog execution.

Display logical relationships and their corresponding geographical entities.

## 20. EXPLAINABLE EXPERT SYSTEM

Implement an emergency response advisor using the existing rule-based architecture.

Support:

- Known facts.
- Working memory.
- Applicable rules.
- Derived conclusions.
- Recommendations.
- Explanation facility.
- Forward chaining.
- Backward chaining.

Connect expert system conclusions to the actual simulated emergency and geographical environment.

Provide a clear explanation of:

- Why a resource was recommended.
- Why a resource was rejected.
- Why a route is unavailable.
- Which facts support a conclusion.
- Which rules were applied.

The expert system must use genuine logical inference.

The rules are educational and must not be represented as validated medical or emergency dispatch protocols.

## 21. ALGORITHM COMPARISON WORKSPACE

Create a professional geographical algorithm comparison interface.

Allow the user to select:

- One starting location.
- One destination.
- Identical road-network conditions.
- Two or more algorithms.

Display synchronized geographical search visualizations.

Compare:

- Road segments explored.
- Nodes expanded.
- Path length in edges.
- Geographical route distance.
- Estimated travel time.
- Total objective cost.
- Actual computation time.
- Maximum frontier size.

Explain differences based on actual measured results.

Do not use artificial grids.

Do not fabricate benchmark results.

## 22. PROFESSIONAL APPLICATION WORKSPACES

Reorganize the entire frontend into meaningful workspaces.

### Workspace 1 — Emergency Operations

Full-screen real geographical map, emergency creation, live rescue missions, resource dispatch, and route replanning.

### Workspace 2 — AI Search Laboratory

Actual geographical search visualization for BFS, DFS, IDS, UCS, and A*.

### Workspace 3 — Algorithm Comparison

Synchronized geographical algorithm experiments.

### Workspace 4 — Rescue Optimization

Hill Climbing and Genetic Algorithm applied to multiple geographical emergency locations.

### Workspace 5 — Resource Allocation

CSP-based emergency vehicle assignment and constraint visualization.

### Workspace 6 — Knowledge and Expert Reasoning

Prolog, knowledge relationships, forward chaining, backward chaining, and explainable recommendations.

### Workspace 7 — Scenario Builder

Create and modify emergencies, rescue resources, road closures, and simulation conditions directly on the actual map.

### Workspace 8 — Mission Reports

Actual mission results, measured algorithm performance, and experiment exports.

Preserve existing functionality even if previous screens are consolidated into these workspaces.

Do not prioritize screen count over usability.

## 23. AI SOURCE CODE INSPECTOR

Retain and improve the actual Python Code Inspector.

Provide a View AI Code button during every algorithm demonstration.

Display:

- Actual Python source.
- Function name.
- Relevant execution stage.
- Current runtime values.
- Actual queue or stack.
- Priority queue.
- Algorithm trace.
- Human-readable explanation.

Allow the instructor to inspect Python implementation without leaving the geographical demonstration.

Provide split-screen mode when requested.

Do not expose arbitrary filesystem access.

## 24. FLAGSHIP UNIVERSITY DEMONSTRATION

Create a reproducible demonstration scenario using actual geographical roads around COMSATS University Islamabad.

Scenario title:

Intelligent Emergency Response — Islamabad

The scenario must include:

- A simulated road accident.
- A real geographical emergency location.
- Real mapped hospital locations.
- Multiple simulated rescue vehicles.
- Different vehicle capabilities.
- A road closure.
- Alternative road routes.

Demonstration sequence:

1. Open the actual Islamabad map.
2. Select the emergency location.
3. Identify nearby mapped hospitals.
4. Run expert system reasoning.
5. Allocate a compatible vehicle using CSP.
6. Select A*.
7. Animate actual geographical search exploration.
8. Display the selected route.
9. Start simulated rescue vehicle movement.
10. Close a road directly on the map.
11. Detect the route disruption.
12. Recalculate the route.
13. Continue the rescue mission.
14. Reach the emergency location.
15. Simulate hospital transport.
16. Display actual measured results.
17. Compare A* with UCS and BFS.
18. Open the actual Python implementation.

The entire sequence must be interactive.

It must not be a prerecorded demonstration.

Provide a guided presentation mode that makes each stage easy to understand.

## 25. AI LAB MANUAL REQUIREMENTS

Preserve all 13 instructional topics:

- Python Revision.
- Python Collections.
- Breadth First Search.
- Depth First Search.
- Iterative Deepening Search.
- Uniform Cost Search.
- A* Search.
- Hill Climbing.
- Genetic Algorithm.
- Constraint Satisfaction Problem.
- Introduction to Prolog.
- Complex Knowledge Base.
- Expert Systems.

Also preserve:

- Intelligent agents.
- First Order Logic.
- Forward chaining.
- Backward chaining.
- Logical inference.
- Explanation facilities.

Update the academic traceability matrix.

For every topic, document:

- Python or Prolog source file.
- Actual implementation.
- Practical geographical application.
- Interactive demonstration.
- Automated correctness test.
- Verification evidence.

Do not mark topics complete without actual evidence.

## 26. SECURITY AND DATA INTEGRITY

Maintain all existing security controls.

Implement:

- Strict geographical coordinate validation.
- Bounded geographical requests.
- Request timeouts.
- Safe external data acquisition.
- Validated GeoJSON.
- Input size limits.
- Safe local dataset storage.
- Path traversal protection.
- Prolog query allowlists.
- Algorithm execution limits.
- WebSocket origin validation.
- Localhost binding.
- Restricted CORS.
- Dependency security scanning.

Do not expose credentials.

Do not collect personal location information without explicit permission.

Do not claim live emergency information when data is simulated.

Clearly identify data sources and estimated values.

Do not compromise security to accelerate development.

## 27. PERFORMANCE REQUIREMENTS

Optimize for MacBook Air M1 with 16 GB RAM.

Use:

- Efficient geographical map layers.
- Batched GeoJSON updates.
- Bounded road-network datasets.
- Cached road-network calculations.
- Efficient Python adjacency lists.
- Bounded algorithm traces.
- Asynchronous communication.
- Cancellation of long-running jobs.
- Appropriate CPU workload isolation.

Avoid unnecessary 3D rendering.

Avoid thousands of individual React DOM markers.

Do not freeze the browser during search execution.

## 28. DEVELOPMENT PRIORITIES

Execute in the following order:

Phase 1: Inspect existing code and create a Git checkpoint.

Phase 2: Acquire and cache actual geographical road-network data.

Phase 3: Adapt Python algorithms to the real geographical graph.

Phase 4: Verify BFS, DFS, IDS, UCS, and A* correctness.

Phase 5: Completely reconstruct the frontend around MapLibre.

Phase 6: Implement geographical emergency creation and route visualization.

Phase 7: Implement actual search trace animation.

Phase 8: Implement simulated GPS vehicle movement and dynamic replanning.

Phase 9: Integrate optimization, CSP, Prolog, and expert systems.

Phase 10: Complete the guided university demonstration.

Phase 11: Verify offline functionality, security, performance, and all academic requirements.

Phase 12: Complete documentation and final testing.

Do not spend excessive time on decorative components before the core geographical experience works.

## 29. MANDATORY VISUAL VERIFICATION

Open the actual application in Chrome.

Inspect the interface on a MacBook-sized display.

Verify that:

- The geographical map occupies most of the screen.
- Actual roads are visible.
- Real geographical locations are recognizable.
- Emergency locations are understandable.
- The active algorithm is clearly identified.
- Search exploration is visible on actual roads.
- The selected route is clearly visible.
- Simulated vehicle movement is visible.
- Dynamic road closures are visible.
- Replanning is understandable.
- AI explanations are readable.
- Controls are intuitive.
- The application no longer resembles a generic dashboard.

Capture actual screenshots and a short demonstration recording if available.

Do not declare the redesign successful merely because automated tests pass.

## 30. FINAL ACCEPTANCE CRITERIA

The application is acceptable only if:

- It uses actual geographical road-network data.
- It displays actual geographical locations.
- It no longer depends on an artificial city grid.
- Core AI algorithms are manually implemented in Python.
- Actual algorithm execution is visible.
- Simulated vehicles follow actual road geometry.
- Dynamic road closures trigger genuine route replanning.
- Resource allocation uses genuine CSP.
- Optimization uses genuine Hill Climbing and Genetic Algorithm.
- Prolog queries execute through actual SWI-Prolog.
- Expert system recommendations use genuine inference.
- All 13 instructional AI lab topics remain covered.
- The frontend is completely reconstructed.
- The system is secure and locally runnable.
- The flagship demonstration works without requiring continuous internet connectivity.
- Automated regression tests pass.
- The application clearly distinguishes real geographical data from simulated emergency operations.

## 31. FINAL DOCUMENTATION AND HANDOFF

Update:

- README.md.
- DEVELOPMENT_STATUS.md.
- docs/ARCHITECTURE.md.
- docs/AI_LAB_TRACEABILITY.md.
- docs/ALGORITHM_GUIDE.md.
- docs/VIVA_PREPARATION.md.
- docs/DEMONSTRATION_GUIDE.md.
- docs/COMPLETION_AUDIT.md.

Create geographical data documentation covering:

- Data sources.
- Acquisition process.
- Licensing and attribution.
- Geographical coverage.
- Dataset limitations.
- Offline preparation.
- Real versus simulated information.

Provide:

- Actual application screenshots.
- Verified algorithm results.
- Test results.
- Security verification.
- Known limitations.
- Exact startup commands.
- Final local Git commit.

Keep the application running locally.

Do not push to a remote repository without explicit authorization.

## 32. FINAL INSTRUCTION

Stop improving the previous cartoon or artificial city interface.

Do not create another miniature grid.

Do not build another administrative dashboard.

Reconstruct RescueRoute as a professional, interactive, real-world geographical AI emergency response decision-support application.

The instructor should be able to select an actual location, observe AI algorithms exploring actual roads, watch a simulated rescue vehicle navigate those roads, introduce a road closure, and see the AI respond intelligently.

Begin implementation immediately.

Do not merely provide a plan.

Build, run, inspect, test, debug, and verify the actual application.
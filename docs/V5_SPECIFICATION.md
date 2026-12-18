# RESCUEROUTE AI V5 — MULTI-CITY REAL-WORLD INTELLIGENT EMERGENCY RESPONSE PLATFORM

## 1. EXISTING PROJECT STATUS

RescueRoute AI V4 has been implemented and verified.

The latest verified local Git commit is `2a2f213`.

The previous implementation reportedly includes:

- Eight functional application workspaces.
- 84 Python tests.
- 27 Chrome browser tests.
- Genuine Python search algorithms.
- SWI-Prolog knowledge representation.
- CSP resource allocation.
- Hill Climbing and Genetic Algorithm optimization.
- Real geographical road-network routing.
- Simulated GPS vehicle movement.
- Dynamic road closures and route replanning.
- Hospital transport simulation.
- Offline demonstration capability.

However, the current geographical dataset only covers the COMSATS–Park Road area of Islamabad.

This geographical limitation must now be addressed.

The objective is to transform RescueRoute into a professional, practical, multi-city geographical emergency response and AI decision-support platform.

## 2. NON-NEGOTIABLE PRODUCT REQUIREMENTS

The user explicitly rejects:

- Cartoon environments.
- Artificial city grids.
- Artificial buildings.
- Toy-like vehicles.
- Sticker-based geographical environments.
- Fake road networks.
- Hardcoded algorithm results.
- Decorative animations without functionality.
- Generic administrative dashboards.
- Artificial geographical information.

Use actual geographical data.

The application should feel like professional navigation software combined with emergency dispatch and geographical decision-support capabilities.

All emergency incidents and rescue vehicle operations must be explicitly labeled as simulated unless connected to an authorized real-world source.

Never misrepresent simulated information as actual emergency service information.

## 3. PRESERVE EXISTING VERIFIED FUNCTIONALITY

Before implementation:

1. Inspect the existing repository.
2. Review the current geographical data architecture.
3. Review the existing Python algorithms.
4. Review the frontend and MapLibre integration.
5. Review all eight workspaces.
6. Review the existing tests.
7. Review the academic traceability matrix.
8. Review the completion audit.
9. Run the existing application.
10. Create a local Git checkpoint.

Preserve existing working functionality.

Do not discard verified Python algorithms.

Do not introduce regressions.

Do not weaken security.

Do not rebuild the entire backend unnecessarily.

Extend the existing architecture to support multiple geographical regions.

## 4. EXPAND GEOGRAPHICAL COVERAGE

Support nationwide geographical browsing of Pakistan.

Prepare actual routable road-network datasets for the following target cities:

1. Islamabad.
2. Rawalpindi.
3. Lahore.
4. Karachi.
5. Peshawar.
6. Faisalabad.
7. Multan.
8. Quetta.
9. Hyderabad.
10. Swabi.

Prioritize complete Islamabad and Rawalpindi coverage first.

Then implement additional city datasets.

For each city, acquire meaningful urban geographical coverage rather than a tiny demonstration neighborhood.

Use appropriate administrative boundaries or documented geographical bounding areas.

Display the actual supported routing boundaries on the map when relevant.

Do not claim complete city coverage if only a partial extract is available.

The user must be able to browse the entire country even when a particular region's routing dataset has not yet been installed.

Clearly distinguish:

- Map browsing coverage.
- Installed routing coverage.
- Downloadable routing coverage.
- Unsupported routing areas.

## 5. MULTI-CITY GEOGRAPHICAL ARCHITECTURE

Implement a modular geographical dataset management system.

Each city dataset should contain:

- City identifier.
- City name.
- Province.
- Geographical bounds.
- Road-network nodes.
- Directed road edges.
- Road geometry.
- Road names.
- Road classifications.
- Road lengths.
- Direction restrictions.
- Available speed-limit information.
- Estimated travel costs.
- Hospital locations.
- Other mapped emergency facilities.
- Dataset source.
- Acquisition date.
- Dataset version.
- Licensing information.

Use a city registry or geographical dataset manifest.

Load the selected geographical dataset dynamically.

Do not load all city road networks into memory simultaneously.

Implement an efficient dataset cache.

Support safe switching between cities.

Ensure that switching cities cannot accidentally mix nodes, edges, routes, incidents or mission states from different geographical datasets.

## 6. REAL GEOGRAPHICAL DATA ACQUISITION

Use reliable geographical sources such as:

- OpenStreetMap.
- OSMnx.
- Overpass API.
- Appropriate regional OpenStreetMap extracts.
- Permitted geographical data distribution services.

Prefer efficient regional extracts for larger cities rather than excessive public Overpass requests.

Implement reproducible data acquisition and processing scripts.

Support:

- Download.
- Validate.
- Process.
- Index.
- Cache.
- Update.
- Verify.
- Remove.

Maintain OpenStreetMap attribution and applicable licensing obligations.

Do not bulk-download restricted public map tiles.

Respect provider usage policies and rate limits.

Record actual geographical data provenance.

Do not invent missing road names, hospital locations, road geometry or geographical features.

## 7. PROFESSIONAL MAP EXPERIENCE

The geographical map must remain the primary application interface.

Use MapLibre GL JS with compatible, properly licensed map sources.

Provide the following map modes where legitimate sources are available:

### Street Map

Actual roads, geographical labels, buildings and points of interest.

### Satellite Map

Real satellite imagery from an authorized provider.

### Terrain Map

Geographical terrain and elevation information from an appropriate source.

### Dark Navigation Map

A professional low-light geographical navigation style.

### AI Analysis Map

A simplified geographical style optimized for displaying algorithm exploration and route decisions.

Do not generate artificial satellite imagery.

Do not substitute artificial buildings or cartoon maps.

If satellite or terrain services require credentials, make them optional and clearly explain their configuration requirements.

Do not expose API keys in source code.

The default street map and offline geographical fallback must work without paid services.

## 8. MAP NAVIGATION AND CITY SELECTION

Implement a professional city selection experience.

Provide:

- Searchable city selector.
- Nationwide geographical overview.
- City-level zoom.
- Smooth geographical camera transitions.
- Zoom and pan.
- Map rotation where appropriate.
- Fullscreen mode.
- Reset orientation.
- Fit route.
- Fit active emergency.
- Fit all active vehicles.
- Follow selected vehicle.

Display the selected city prominently.

When the user selects Karachi, the application must navigate to actual Karachi geographical coordinates.

When the user selects Lahore, display actual Lahore roads and locations.

Do not reuse Islamabad geographical data under different city names.

## 9. REAL LOCATION SEARCH

Implement geographical search functionality.

Support searching for:

- Cities.
- Roads.
- Hospitals.
- Universities.
- Landmarks.
- Geographical coordinates.
- Neighborhoods.

Use an appropriate geocoding service or locally indexed geographical features.

Follow the selected geocoding provider's usage policy.

Implement debouncing, caching and request limits.

Provide local search for bundled datasets so the core demonstration works offline.

When a location is selected:

- Focus the map on its actual coordinates.
- Display its name.
- Display available geographical information.
- Identify whether routing is supported.
- Allow the location to become a mission origin, destination or emergency location.

Do not invent search results.

## 10. OPTIONAL CURRENT LOCATION

Provide a "Use My Location" action.

Use browser geolocation only after explicit user permission.

Display the user's location on the geographical map if permission is granted.

Allow it to become a simulated emergency location or routing origin.

Do not continuously collect personal location information.

Do not transmit personal location data to unnecessary external services.

Do not permanently store personal location information by default.

Handle denied permissions gracefully.

The application must remain fully usable without location permission.

## 11. REAL HOSPITAL AND FACILITY DISCOVERY

Display actual mapped hospitals and available emergency-related facilities in each supported city.

For each facility, display available information:

- Facility name.
- Geographical coordinates.
- Facility category.
- Address where available.
- Data source.
- Road-network accessibility.
- Calculated route distance.
- Estimated travel time.

Use the actual road network to determine nearby accessible facilities.

Do not rely only on straight-line distance when ranking hospitals by travel cost.

Allow comparison of:

- Geographically nearest hospital.
- Minimum-road-distance hospital.
- Minimum-estimated-travel-time hospital.

Where hospital equipment, bed availability, emergency department capacity or operational status is not verified, clearly label such values as simulation parameters.

Do not fabricate real hospital availability.

## 12. PROFESSIONAL EMERGENCY CREATION

Allow the user to create a simulated emergency at any supported geographical location.

Support:

- Road accident.
- Medical emergency.
- Building fire.
- Flood-related road disruption.
- Industrial accident.
- Multiple-location emergency.
- Infrastructure failure.

Provide an intuitive emergency creation workflow:

1. Select a city.
2. Search for or click an actual location.
3. Select an emergency category.
4. Configure simulated severity and requirements.
5. Identify nearby facilities.
6. Select or allocate rescue resources.
7. Run the AI decision-making process.
8. Start the simulated rescue mission.

Display the emergency directly on the actual geographical map.

Use professional geographical markers rather than cartoon graphics.

## 13. REAL ROAD-NETWORK ROUTING

Use the actual directed road-network graph.

Support:

- Actual road lengths.
- Road direction restrictions.
- Parallel road edges.
- Road classifications.
- Estimated travel time.
- Road accessibility.
- Simulated congestion.
- Simulated hazard penalties.
- Dynamic road closures.

Route geometry must follow actual roads.

Do not draw straight lines between distant intersections when actual curved road geometry is available.

Ensure route reconstruction preserves the selected road-edge identifiers.

Handle disconnected graphs and unreachable destinations correctly.

Use efficient spatial indexing for snapping geographical positions to valid road-network locations.

## 14. MANUALLY IMPLEMENTED PYTHON AI ALGORITHMS

Preserve and extend the genuine Python implementations of:

- Breadth First Search.
- Depth First Search.
- Iterative Deepening Search.
- Uniform Cost Search.
- A* Search.
- Hill Climbing.
- Genetic Algorithm.
- Constraint Satisfaction Problem.

Do not use built-in routing algorithms from OSMnx, NetworkX or external navigation APIs as replacements for the academic implementations.

External geographical libraries may be used for data acquisition, graph preparation, geographical calculations and visualization.

The actual instructional algorithms must remain manually implemented in Python.

Maintain readable code, meaningful comments, appropriate data structures and clear function boundaries.

## 15. LIVE AI SEARCH ON REAL ROADS

The teacher must be able to observe the actual AI algorithms operating on real geographical roads.

When an algorithm executes, display:

- Starting geographical location.
- Destination.
- Current road intersection.
- Candidate roads.
- Explored roads.
- Search frontier.
- Rejected roads.
- Backtracking where applicable.
- Final route.

Provide distinct visual behavior for every search algorithm.

### BFS

Display level-by-level exploration and the actual FIFO queue.

### DFS

Display deep branch exploration, stack operations and backtracking.

### IDS

Display progressively increasing depth limits and cutoff events.

### UCS

Display cumulative geographical route cost and priority queue decisions.

### A*

Display actual g(n), h(n) and f(n) values.

Use valid geographical heuristics appropriate to the selected cost objective.

Verify optimal-cost equivalence between UCS and A* under supported assumptions.

Use bounded geographical subgraphs for computationally expensive instructional demonstrations such as IDS.

Never fabricate intermediate algorithm states.

## 16. PROFESSIONAL LIVE NAVIGATION EXPERIENCE

Implement a navigation-style rescue mission interface.

When a simulated rescue vehicle is dispatched, display:

- Current geographical position.
- Vehicle direction.
- Current road name where available.
- Destination.
- Remaining route.
- Distance traveled.
- Remaining distance.
- Estimated arrival time.
- Current simulation speed.
- Current mission stage.
- Current AI operation.

Animate movement smoothly along actual road geometry.

Use authoritative Python simulation state.

Provide:

- Start.
- Pause.
- Resume.
- Restart.
- Step.
- Simulation speed.
- Follow vehicle.
- Fit route.
- Cancel mission.

Do not represent estimated arrival times as live traffic predictions.

The user should be able to watch the rescue vehicle navigating actual streets in the selected city.

## 17. DYNAMIC ROAD CLOSURES

Allow the user to click an actual road segment and introduce a simulated closure.

Provide clear visual indication of the affected road.

If the road is part of an active route:

1. Detect the affected route.
2. Pause or safely update the simulated vehicle.
3. Explain the route disruption.
4. Execute the selected Python search algorithm.
5. Display actual search exploration.
6. Calculate an alternative route.
7. Display the original route.
8. Display the alternative route.
9. Compare their distances and estimated travel costs.
10. Continue the mission if a valid alternative exists.

Handle cases where no alternative route is available.

Allow the user to reopen closed roads.

All closures must be explicitly identified as simulated.

## 18. TRAFFIC AND ROAD CONDITION SIMULATION

Introduce configurable traffic and road conditions.

Support:

- Normal traffic.
- Moderate congestion.
- Heavy congestion.
- Road construction.
- Restricted road access.
- Flood-related disruption.
- Emergency road closure.

Allow conditions to be assigned to actual geographical road segments.

Modify the relevant routing cost model.

Demonstrate how UCS and A* respond to changing travel costs.

Clearly distinguish simulated traffic from verified live traffic information.

If a legitimate live traffic provider is integrated later, keep it separate from the simulation layer and document its source, coverage and limitations.

Do not generate random traffic conditions and present them as live traffic data.

## 19. MULTI-VEHICLE EMERGENCY OPERATIONS

Allow several simulated rescue vehicles to operate within a selected geographical region.

Support:

- Ambulances.
- Fire response vehicles.
- Rescue vehicles.

Each simulated resource should contain:

- Identifier.
- Current geographical position.
- Availability.
- Vehicle type.
- Equipment.
- Capacity.
- Assigned emergency.
- Active route.
- Current mission status.

Display vehicle movement simultaneously on the map.

Provide a compact resource panel.

Allow selection of individual vehicles and inspection of their actual mission state.

Preserve safe simulation behavior and existing conflict-handling mechanisms.

## 20. CSP RESOURCE ALLOCATION

Extend the genuine Python CSP solver to operate across the supported city datasets.

Use:

- Emergency incidents as variables.
- Eligible vehicles as domains.
- Actual resource requirements as constraints.

Constraints should include:

- Vehicle availability.
- Required equipment.
- Vehicle compatibility.
- Capacity.
- Road-network reachability.
- Maximum configured response cost.
- Simulated hospital eligibility.

Visualize:

- Candidate resources.
- Rejected assignments.
- Violated constraints.
- Backtracking.
- Accepted assignments.

Explain why the geographically nearest vehicle may not be the most suitable vehicle.

Use genuine solver results.

## 21. GEOGRAPHICAL ROUTE OPTIMIZATION

Allow users to select multiple actual geographical emergency locations.

Use real road-network costs between those locations.

Implement and visualize the existing Hill Climbing and Genetic Algorithm methods.

Show:

- Initial visiting sequence.
- Initial geographical route.
- Initial cost.
- Candidate solutions.
- Accepted improvements.
- Final sequence.
- Final geographical route.
- Final cost.
- Actual measured improvement.

For Genetic Algorithm, additionally show:

- Chromosomes.
- Population.
- Fitness.
- Parent selection.
- Crossover.
- Mutation.
- Survivor selection.
- Generation progress.

Do not guarantee an improvement if none is achieved.

Use cached geographical pairwise costs where appropriate.

Handle unreachable locations.

## 22. KNOWLEDGE BASE AND EXPERT SYSTEM

Extend the existing genuine SWI-Prolog and Python reasoning systems to support geographical entities from multiple cities.

Support facts and rules involving:

- Cities.
- Hospitals.
- Emergency locations.
- Rescue vehicles.
- Equipment.
- Accessibility.
- Resource requirements.
- Simulated hazards.
- Resource eligibility.

Preserve:

- Facts.
- Rules.
- Queries.
- Unification.
- Recursion.
- Backtracking.
- Complex knowledge representation.
- Forward chaining.
- Backward chaining.
- Explanation facilities.

Display the actual geographical entities associated with a logical conclusion.

Explain the actual reasoning process.

Do not replace the expert system with an LLM or hardcoded recommendations.

The rules are educational and must not be represented as validated medical or emergency dispatch protocols.

## 23. INTERCITY ROUTING

Implement intercity routing where continuous geographical road-network data is available.

Begin with Islamabad–Rawalpindi using a connected metropolitan road-network extract.

Support other intercity routes only when the required connecting road-network data is available.

Do not artificially connect disconnected city graphs.

Do not fabricate motorway or highway connections.

When an intercity route is supported, display:

- Origin city.
- Destination city.
- Actual road geometry.
- Route distance.
- Estimated travel time.
- Selected algorithm.
- Route accessibility.
- Actual algorithm results.

If the necessary dataset is unavailable, provide a clear explanation and an appropriate dataset installation option.

Nationwide browsing must not be misrepresented as nationwide routing support.

## 24. GEOGRAPHICAL DATASET MANAGER

Create a professional dataset management workspace or settings panel.

For each city, display:

- Dataset availability.
- Installation status.
- Geographical coverage.
- Download size where known.
- Actual installed size.
- Number of graph nodes.
- Number of road edges.
- Number of mapped facilities.
- Acquisition date.
- Dataset version.
- Offline availability.

Provide:

- Download dataset.
- Update dataset.
- Verify dataset.
- Activate dataset.
- Remove dataset.
- Cancel download.

Use background processing for large dataset preparation.

Display genuine progress.

Validate downloaded data before activation.

Do not overwrite a verified working dataset with incomplete or corrupted data.

## 25. OFFLINE FUNCTIONALITY

Preserve and extend the verified offline capabilities.

Bundle at least one complete demonstration-ready geographical dataset.

Prefer a connected Islamabad–Rawalpindi metropolitan dataset if it can be prepared and verified reliably.

Allow additional city datasets to be downloaded and cached.

Once a dataset is installed, the following must work without internet connectivity:

- Geographical road display using permitted local data.
- Local location search.
- Emergency creation.
- Python search algorithms.
- Route visualization.
- Simulated vehicle movement.
- Dynamic road closures.
- Route replanning.
- CSP.
- Hill Climbing.
- Genetic Algorithm.
- Prolog.
- Expert system reasoning.

Satellite imagery and external geocoding may remain optional online features.

Do not make the core academic demonstration depend on them.

Test offline functionality with external browser traffic blocked.

## 26. FRONTEND DESIGN AND USER EXPERIENCE

Maintain a professional geographical application interface.

Avoid returning to the previous dashboard-first design.

The geographical map should occupy most of the available workspace.

Use:

- Compact navigation.
- Readable typography.
- Neutral professional surfaces.
- Clear geographical layers.
- Contextual controls.
- Collapsible panels.
- Meaningful status indicators.
- Smooth transitions.
- Clear visual hierarchy.

Retain RescueRoute branding using restrained Racing Orange accents.

The interface should resemble professional geographical software rather than a generic website template.

Do not surround the map with excessive statistics cards.

Provide a dedicated presentation mode with large labels and controls suitable for a classroom projector.

## 27. LIVE AI DECISION PANEL

Always communicate what the system is actually doing.

Display:

- Current emergency.
- Current AI algorithm.
- Current execution stage.
- Current decision.
- Reason for the decision.
- Relevant runtime values.
- Next mission stage.

Generate explanations from actual backend events.

Example:

"A* is evaluating alternative roads because the original route has been blocked."

"UCS selected a longer geographical route because its estimated travel cost is lower."

"The resource allocation solver rejected Vehicle 02 because it lacks the required equipment."

These are explanation examples only.

Actual messages must correspond to genuine runtime events.

## 28. AI SOURCE CODE INSPECTOR

Preserve the actual Python source code inspector.

Provide access during every instructional demonstration.

Display:

- Actual Python source file.
- Relevant function.
- Current execution stage.
- Runtime variables.
- Queue.
- Stack.
- Priority queue.
- Depth limit.
- Cost calculations.
- Constraint checks.
- Optimization operations.

Provide an optional split-screen view showing the actual geographical simulation and Python implementation.

Maintain strict source-file allowlists.

Do not expose arbitrary filesystem access.

## 29. ACADEMIC LAB MANUAL COVERAGE

Preserve all 13 instructional topics from the CSC 462 Artificial Intelligence Lab Manual:

- Lab 01: Python Revision.
- Lab 02: Python Collections.
- Lab 03: Breadth First Search.
- Lab 04: Depth First Search.
- Lab 05: Iterative Deepening Search.
- Lab 06: Uniform Cost Search.
- Lab 07: A* Search.
- Lab 08: Hill Climbing.
- Lab 10: Genetic Algorithm.
- Lab 11: Constraint Satisfaction Problem.
- Lab 12: Introduction to Prolog.
- Lab 13: Complex Knowledge Base.
- Lab 14: Expert Systems.

Also preserve:

- Intelligent agents.
- First Order Logic.
- Logical inference.
- Forward chaining.
- Backward chaining.

Update the academic traceability matrix.

Every topic must have:

- Actual source implementation.
- Practical geographical application.
- Interactive demonstration.
- Correctness test.
- Verification evidence.

Do not sacrifice academic coverage while expanding geographical functionality.

## 30. PERFORMANCE REQUIREMENTS

Target the user's MacBook Air M1 with 16 GB RAM.

Use:

- Lazy geographical dataset loading.
- Efficient spatial indexes.
- Compact graph representations.
- Cached road-network costs.
- Efficient GeoJSON or vector layers.
- Batched geographical updates.
- Bounded search traces.
- Background dataset processing.
- Algorithm cancellation.
- Appropriate execution timeouts.
- Efficient WebSocket updates.

Do not load nationwide routing data into memory unnecessarily.

Do not render thousands of individual React DOM markers.

Keep the frontend responsive during geographical searches and dataset preparation.

Measure actual startup time, dataset loading time, routing performance and browser responsiveness.

Do not fabricate performance benchmarks.

## 31. SECURITY AND DATA INTEGRITY

Preserve all existing security controls.

Implement or verify:

- Strict coordinate validation.
- Dataset identifier validation.
- Safe geographical request boundaries.
- Request timeouts.
- Download size limits.
- Validated geographical files.
- Safe archive extraction.
- Path traversal protection.
- Restricted CORS.
- WebSocket origin validation.
- Localhost binding.
- Prolog query allowlists.
- Source-code allowlists.
- Dependency security checks.
- API request limits.
- Algorithm execution limits.

Prevent arbitrary URL downloads and unsafe external data requests.

Do not expose credentials.

Do not expose the application publicly.

Do not compromise functionality or security to meet the deadline.

## 32. FLAGSHIP UNIVERSITY DEMONSTRATIONS

Prepare the following reproducible demonstrations using actual acquired geographical data.

### Demonstration A — Islamabad Emergency Response

Create an emergency near COMSATS University Islamabad.

Identify an accessible mapped hospital.

Run A*.

Dispatch a simulated ambulance.

Close a road during movement.

Recalculate the route.

Complete the simulated rescue mission.

### Demonstration B — Islamabad–Rawalpindi Routing

Use the connected metropolitan road network.

Select an origin in Islamabad and a destination in Rawalpindi.

Compare BFS, UCS and A*.

Display actual geographical route differences.

### Demonstration C — Multi-City Switching

Switch between installed city datasets.

Demonstrate that actual roads, geographical features, hospitals and routing results change.

### Demonstration D — Multi-Emergency Optimization

Select multiple actual geographical locations.

Compare initial and optimized rescue sequences using Hill Climbing and Genetic Algorithm.

### Demonstration E — Intelligent Resource Allocation

Create multiple emergencies and simulated rescue resources.

Demonstrate CSP constraints, rejected assignments and successful allocation.

### Demonstration F — Expert Reasoning

Execute actual Prolog queries and forward/backward chaining.

Display the facts, rules, conclusions and corresponding geographical entities.

## 33. DEVELOPMENT PRIORITY

Execute the implementation in the following order:

Phase 1: Inspect and preserve V4.

Phase 2: Implement the multi-city dataset architecture.

Phase 3: Expand Islamabad and Rawalpindi geographical coverage.

Phase 4: Verify connected metropolitan routing.

Phase 5: Implement nationwide geographical browsing and city selection.

Phase 6: Acquire and verify additional city datasets.

Phase 7: Implement location search and facility discovery.

Phase 8: Improve professional navigation and mission controls.

Phase 9: Extend AI visualization and resource allocation.

Phase 10: Verify offline capabilities.

Phase 11: Complete security, performance and regression testing.

Phase 12: Complete documentation and final handoff.

Do not allow downloading large geographical datasets to prevent completion of the verified core application.

If an external geographical source is temporarily unavailable, retain the working dataset, document the blocker and continue implementing other features.

## 34. MANDATORY TESTING

Run all existing tests.

Add new tests for:

- City switching.
- Dataset installation.
- Dataset validation.
- Corrupted dataset handling.
- Cross-city state isolation.
- Geographical coordinate validation.
- Real road geometry reconstruction.
- One-way road restrictions.
- Disconnected graphs.
- Intercity routing.
- Hospital discovery.
- Dynamic road closures.
- Traffic cost changes.
- Algorithm correctness.
- Offline functionality.
- Security restrictions.

Run Chrome browser tests across all workspaces.

Inspect the actual geographical interface visually.

Verify actual vehicle movement and actual AI execution.

Do not declare a city operational unless its geographical dataset and routing behavior have been tested.

## 35. FINAL ACCEPTANCE CRITERIA

RescueRoute AI V5 is acceptable only if:

1. Nationwide geographical map browsing works.
2. Multiple actual city datasets are supported.
3. Installed city datasets contain real road geometry.
4. The application clearly identifies routing coverage.
5. City switching works correctly.
6. Location search works.
7. Actual mapped hospitals are discoverable.
8. Simulated vehicles follow real roads.
9. Dynamic road closures trigger genuine replanning.
10. AI algorithms remain manually implemented in Python.
11. Actual algorithm execution is visible.
12. CSP, optimization and reasoning remain functional.
13. All 13 instructional lab topics remain covered.
14. Offline demonstration functionality is preserved.
15. Security controls remain operational.
16. The frontend remains professional and simulation-first.
17. No artificial city grid or cartoon environment is introduced.
18. Actual geographical information is clearly distinguished from simulated emergency operations.
19. Existing verified functionality does not regress.
20. The application is runnable on the user's MacBook.

## 36. FINAL HANDOFF

Update:

- README.md.
- DEVELOPMENT_STATUS.md.
- docs/ARCHITECTURE.md.
- docs/AI_LAB_TRACEABILITY.md.
- docs/ALGORITHM_GUIDE.md.
- docs/DEMONSTRATION_GUIDE.md.
- docs/VIVA_PREPARATION.md.
- docs/COMPLETION_AUDIT.md.
- Geographical dataset documentation.
- Licensing and attribution documentation.

Provide:

- Actual supported cities.
- Actual installed geographical coverage.
- Dataset sizes.
- Graph node and edge counts.
- Verified geographical routing results.
- Actual screenshots.
- Recorded demonstration.
- Test results.
- Security verification.
- Performance measurements.
- Known limitations.
- Exact launch commands.
- Final local Git commit.

Clearly distinguish implemented, partially implemented and unavailable features.

Keep the application running locally.

Do not push to a remote repository without explicit authorization.

## 37. FINAL INSTRUCTION

Do not create another artificial simulation environment.

Do not create another cartoon map.

Do not simply add city names to a dropdown.

Implement actual geographical datasets, actual road-network routing, genuine Python AI algorithms, professional geographical visualization and practical emergency decision-making.

The objective is to create a convincing real-world geographical AI decision-support prototype that can be demonstrated interactively to a university instructor.

Begin implementation immediately.

Build, run, inspect, test, debug and verify the application.

Do not merely provide an implementation plan.
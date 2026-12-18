# RESCUEROUTE AI V7 — AUTONOMOUS INTELLIGENT EMERGENCY DISPATCH AND MULTI-ALGORITHM ROUTE SELECTION

## 1. PRIMARY OBJECTIVE

Transform the existing RescueRoute AI application into an autonomous, intelligent emergency response and dispatch system.

The application currently contains multiple AI algorithms, geographical datasets, emergency simulation functionality, resource allocation, optimization and logical reasoning.

However, these functionalities must now operate together as one integrated autonomous AI system.

The user does not want to manually perform every decision.

The system itself must analyze emergencies, select resources, execute algorithms, compare solutions, recommend routes, select hospitals, dispatch simulated vehicles and respond to changing geographical conditions.

The primary interaction should be:

Report Emergency → AI Analyzes → AI Decides → AI Executes → AI Monitors → AI Replans → Mission Completed.

Do not simply create another independent algorithm comparison page.

Make autonomous emergency response the flagship functionality and default landing workspace of RescueRoute AI.

## 2. PRESERVE EXISTING IMPLEMENTATION

Inspect the current repository and determine the latest actual implementation state.

Preserve:

- All verified Python algorithms.
- All geographical datasets.
- Ten-city routing functionality.
- Islamabad–Rawalpindi connected routing.
- MapLibre geographical visualization.
- Existing FastAPI backend.
- SWI-Prolog knowledge base.
- Expert system.
- CSP solver.
- Hill Climbing.
- Genetic Algorithm.
- Intelligent agents.
- Existing security controls.
- Algorithm execution history.
- Source code inspection.
- Offline demonstration functionality.
- All 13 instructional AI lab topics.

Create a Git checkpoint before major changes.

Do not introduce artificial grids, cartoon environments, fake geographical data or hardcoded AI decisions.

## 3. AUTONOMOUS EMERGENCY RESPONSE MODE

Create a primary workspace named:

Autonomous Emergency Response

This workspace must be the default application landing experience.

Provide a prominent Report Emergency action.

The user should only need to provide essential emergency information:

- Emergency location.
- Emergency category.
- Incident details.
- Number of simulated victims, if known.
- Relevant observable conditions.

Provide sensible demonstration defaults where appropriate.

Do not require the user to manually select:

- Ambulance.
- Hospital.
- Search algorithm.
- Final route.
- Resource assignment.
- Response priority.
- Replanning algorithm.

These decisions must be made automatically by the AI system.

Allow an optional supervised manual override, but keep autonomous operation as the default.

## 4. AUTONOMOUS AI ORCHESTRATION ENGINE

Implement a genuine Python-based orchestration engine that coordinates all existing AI components.

Suggested module:

`backend/app/agents/emergency_orchestrator.py`

Adapt the filename to the existing repository architecture.

The orchestrator must coordinate:

1. Emergency analysis.
2. Knowledge base reasoning.
3. Resource discovery.
4. CSP allocation.
5. Multi-algorithm route calculation.
6. Route evaluation.
7. Automatic route selection.
8. Hospital selection.
9. Simulated vehicle dispatch.
10. Mission monitoring.
11. Dynamic replanning.
12. Mission completion.
13. Report generation.

Implement explicit mission states and valid transitions.

Prevent invalid transitions, duplicate dispatches and stale AI decisions.

Every decision must be traceable to the responsible algorithm, input, output and decision reason.

Do not implement autonomy using random selections or hardcoded successful outcomes.

## 5. INTELLIGENT AGENT ARCHITECTURE

Implement or extend the following cooperating intelligent agents.

### Emergency Analysis Agent

Responsibilities:

- Analyze reported incident facts.
- Determine simulated emergency category.
- Determine response priority.
- Identify required resources.
- Apply genuine expert system rules.

### Resource Allocation Agent

Responsibilities:

- Discover available simulated vehicles.
- Evaluate resource capabilities.
- Check equipment requirements.
- Evaluate geographical reachability.
- Execute CSP.
- Select eligible resources.

### Route Planning Agent

Responsibilities:

- Execute BFS.
- Execute DFS.
- Execute IDS.
- Execute UCS.
- Execute A*.
- Collect actual route results.
- Evaluate geographical travel costs.

### Decision-Making Agent

Responsibilities:

- Compare valid candidate routes.
- Evaluate emergency objectives.
- Select the best available route.
- Explain the selection.
- Reject invalid or unreachable routes.

### Hospital Selection Agent

Responsibilities:

- Discover actual mapped hospitals.
- Evaluate simulated capabilities and availability.
- Evaluate geographical accessibility.
- Apply knowledge base rules and constraints.
- Select an eligible destination.

### Mission Monitoring Agent

Responsibilities:

- Monitor simulated vehicle position.
- Detect geographical disruptions.
- Detect invalid routes.
- Trigger automatic replanning.
- Monitor mission progress.

### Optimization Agent

Responsibilities:

- Handle multiple emergencies.
- Optimize eligible multi-location missions.
- Execute Hill Climbing.
- Execute Genetic Algorithm.
- Compare actual optimization results.

Agents must cooperate through actual Python state and events.

Do not merely display agent names without functional implementations.

## 6. AUTOMATIC EMERGENCY ANALYSIS

Use the existing expert system and knowledge base.

Analyze facts such as:

- Emergency type.
- Reported conditions.
- Number of simulated victims.
- Accessibility.
- Required equipment.
- Available resources.

Automatically derive:

- Simulated response priority.
- Required vehicle type.
- Required equipment.
- Relevant response constraints.
- Eligible hospital capabilities.
- Recommended routing objective.

Use genuine forward chaining and backward chaining.

Display the actual facts and rules responsible for the conclusion.

Clearly identify the rules as educational simulation rules, not validated medical triage or emergency dispatch protocols.

## 7. AUTOMATIC AMBULANCE SELECTION

Do not require manual ambulance selection.

Use the actual CSP solver.

Evaluate available simulated ambulances according to:

- Availability.
- Current geographical position.
- Vehicle type.
- Equipment.
- Capacity.
- Road-network reachability.
- Estimated response cost.
- Existing mission assignments.

Treat required capabilities and accessibility as hard constraints.

Among eligible vehicles, evaluate actual geographical response costs.

Select the most suitable available ambulance using a documented objective.

Display:

- Candidate ambulances.
- Eligible ambulances.
- Rejected ambulances.
- Reasons for rejection.
- Estimated response costs.
- Final selected ambulance.

If no eligible ambulance exists, display an understandable failure result.

Do not dispatch an unsuitable resource.

## 8. AUTOMATIC MULTI-ALGORITHM ROUTE CALCULATION

Whenever an eligible ambulance is selected, automatically execute:

- BFS.
- DFS.
- IDS.
- UCS.
- A*.

Use identical origin and destination coordinates, road-network conditions and geographical dataset versions.

Use the actual manually implemented Python algorithms.

For every algorithm, collect:

- Execution status.
- Path found or not found.
- Complete road-edge sequence.
- Actual geographical route geometry.
- Route distance.
- Estimated travel time.
- Objective cost.
- Nodes expanded.
- Unique nodes visited.
- Maximum frontier size.
- Actual computation time.
- Termination reason.

Run computationally expensive algorithms with appropriate execution budgets.

Use cancellation and bounded concurrency.

Do not delay simulated dispatch indefinitely while waiting for DFS or IDS.

The primary routing decision may proceed once a valid suitable route is available under the configured dispatch policy.

Remaining algorithm comparisons may complete asynchronously.

Clearly label pending, completed, failed and execution-limited results.

## 9. AUTOMATIC ROUTE COMPARISON

Create a prominent live route comparison interface.

Automatically populate a comparison table with:

Algorithm | Status | Distance | Estimated Arrival | Objective Cost | Nodes Expanded | Computation Time

Display actual geographical routes on the map.

Use distinct colors and line styles.

Allow the user to inspect individual routes.

Automatically group identical routes rather than artificially modifying them.

Highlight:

- Shortest geographical route.
- Lowest estimated travel time.
- Lowest configured hazard-adjusted cost.
- Lowest measured computation time.
- Minimum road-edge count.

Do not confuse algorithm execution speed with ambulance travel speed.

All values must originate from actual backend execution.

## 10. INTELLIGENT ROUTE SELECTION ENGINE

Implement a deterministic, explainable route selection engine.

The default emergency response objective should be minimum estimated arrival time, subject to configured accessibility and safety constraints.

Support alternative objectives when derived from the educational emergency rules:

- Minimum geographical distance.
- Minimum estimated travel time.
- Minimum configured hazard-adjusted cost.
- Minimum road-edge count for instructional experiments.

Reject:

- Unreachable routes.
- Routes containing closed roads.
- Routes violating hard constraints.
- Invalid route geometries.
- Incomplete algorithm results.

Compare valid candidate routes using the same objective function.

Select the route with the best objective value.

Use documented deterministic tie-breaking rules.

For example, when A* and UCS produce equal objective costs, the system may prefer the route with fewer configured hazards or use measured computational efficiency as a secondary criterion.

Do not always select A*.

Do not hardcode algorithm rankings.

If BFS, UCS or another algorithm produces the most suitable valid result under the configured objective, allow that result to be selected.

Display the exact reason for the decision.

## 11. AUTOMATIC HOSPITAL SELECTION

After analyzing emergency requirements, automatically identify suitable mapped hospitals.

Use:

- Actual geographical hospital locations.
- Actual road-network accessibility.
- Estimated travel time.
- Simulated hospital capabilities.
- Simulated equipment availability.
- Simulated capacity.
- Relevant expert system rules.

Use genuine Prolog reasoning and constraint evaluation.

Evaluate eligible hospital candidates using geographical routing costs.

Select a suitable hospital automatically.

Display:

- Candidate hospitals.
- Rejected hospitals.
- Reasons for rejection.
- Estimated travel costs.
- Selected hospital.
- Explanation of the decision.

Do not fabricate real hospital operational status or bed availability.

All unverified hospital capabilities and availability values must be explicitly labeled as simulated.

## 12. TWO-STAGE INTELLIGENT ROUTING

Every ambulance mission must support two geographical routing stages.

### Stage One — Emergency Response

Ambulance current location → Emergency location.

Automatically execute and compare the required search algorithms.

Automatically select the recommended route.

### Stage Two — Hospital Transport

Emergency location → Selected eligible hospital.

Automatically calculate and compare geographical routes.

Automatically select the recommended hospital transport route.

Display separate results for both stages.

Calculate the complete simulated mission distance and estimated travel duration.

Revalidate the hospital and transport route before starting the second stage.

## 13. AUTOMATIC SIMULATED AMBULANCE DISPATCH

Once the AI has selected a valid ambulance and response route, automatically start the simulated mission.

Do not require another manual dispatch action in autonomous mode.

Display:

- Selected ambulance.
- Selected algorithm.
- Selected route.
- Current geographical position.
- Current road.
- Remaining distance.
- Estimated arrival time.
- Current mission stage.

Animate the simulated ambulance along actual geographical road geometry.

Use the authoritative Python simulation engine.

Provide pause, resume, emergency stop and supervised override controls.

These controls are for simulation supervision, not mandatory decision-making.

Never connect the prototype to actual emergency dispatch systems without explicit authorization and appropriate validation.

## 14. AUTOMATIC DYNAMIC REPLANNING

Continuously monitor the simulated mission.

If a simulated road closure or traffic condition invalidates or materially changes the selected route:

1. Detect the disruption.
2. Identify the affected road segment.
3. Reevaluate the current route.
4. Execute appropriate search algorithms.
5. Compare valid alternatives.
6. Automatically select a replacement route.
7. Display the decision explanation.
8. Resume simulated movement.

Do not require the user to manually select a replacement algorithm or route.

Display:

- Original route.
- Updated route.
- Original estimated travel cost.
- Updated estimated travel cost.
- Selected algorithm.
- Reason for replanning.
- Replanning computation time.

If no valid alternative exists, safely pause the simulated mission and explain the problem.

Do not teleport the simulated ambulance to another road.

## 15. MULTIPLE EMERGENCY RESPONSE

Support simultaneous simulated emergencies.

Automatically evaluate incident priorities.

Use CSP to allocate compatible available resources.

Prevent assigning the same unavailable vehicle to conflicting missions.

Where a multi-location mission is appropriate under the configured simulation constraints:

- Generate an initial visiting sequence.
- Execute Hill Climbing.
- Execute Genetic Algorithm.
- Compare the resulting objective costs.
- Automatically select the most suitable valid sequence.
- Calculate individual geographical routes.
- Execute the optimized simulated mission.

Do not use multi-location optimization to override urgent incident priorities or hard resource constraints.

Display before-and-after routes and actual optimization results.

## 16. AUTONOMOUS DECISION TIMELINE

Create a prominent AI decision timeline.

Every meaningful AI decision must generate a structured event containing:

- Decision identifier.
- Responsible agent.
- Responsible algorithm.
- Input summary.
- Candidate options.
- Selected option.
- Rejected options.
- Decision reason.
- Actual output.
- Execution timestamp.
- Execution status.

Display understandable messages such as:

Emergency analyzed using expert system rules.

Ambulance selected using CSP.

Five geographical search algorithms started.

Minimum-cost route identified.

Hospital selected using eligibility constraints.

Road disruption detected.

Alternative route selected automatically.

Mission completed.

These are examples only.

Actual messages must be generated from genuine runtime events.

## 17. CLEAR FINAL OUTPUT FOR EVERY DECISION

Every AI component must automatically display its final output.

Emergency analysis must display derived requirements.

CSP must display final resource assignments.

Search algorithms must display calculated geographical routes and measured metrics.

Route selection must display the selected route and comparison results.

Prolog must display actual query results and bindings.

Expert systems must display recommendations and supporting rules.

Hill Climbing must display initial and final solutions.

Genetic Algorithm must display final chromosome, route and fitness results.

Mission completion must display the final mission report.

Do not hide important outputs behind technical tabs.

The user must always understand what the AI has decided and why.

## 18. PROFESSIONAL AUTONOMOUS OPERATIONS GUI

Improve the existing geographical frontend.

The main interface should contain:

### Compact Header

- RescueRoute AI branding.
- Selected city.
- Autonomous mode indicator.
- Current mission status.

### Main Geographical Map

- Actual geographical roads.
- Emergency location.
- Available simulated ambulances.
- Actual mapped hospitals.
- Candidate routes.
- Selected route.
- Simulated vehicle movement.
- Simulated road closures.

### Emergency Reporting Panel

- Location selection.
- Emergency category.
- Incident details.
- Report Emergency action.

### AI Decision Panel

- Current agent.
- Current algorithm.
- Current operation.
- Decision explanation.
- Execution progress.

### Route Comparison Panel

- All algorithm results.
- Recommended route.
- Comparison metrics.
- Route visibility controls.

### Mission Summary

- Selected ambulance.
- Selected hospital.
- Response route.
- Transport route.
- Estimated arrival.
- Mission completion status.

Use clear typography and restrained Racing Orange branding.

Keep the map prominent.

Do not create a cartoon environment, artificial grid or cluttered administrative dashboard.

## 19. TWO APPLICATION MODES

Provide two clearly differentiated modes.

### Autonomous Mode — Default

The AI automatically performs all supported emergency response decisions.

The user reports an emergency and observes the complete process.

### AI Laboratory Mode

The user can manually select individual algorithms for academic experimentation.

Preserve:

- BFS.
- DFS.
- IDS.
- UCS.
- A*.
- Hill Climbing.
- Genetic Algorithm.
- CSP.
- Prolog.
- Expert systems.
- Source inspection.
- Step-by-step execution.

This mode is important for university viva preparation.

Do not force manual laboratory controls into the autonomous emergency workflow.

## 20. EXPLAINABLE AI

Every automatic decision must provide a Why This Decision action.

Display:

- Facts considered.
- Constraints evaluated.
- Candidate options.
- Applied rules.
- Algorithm used.
- Actual objective values.
- Selected solution.
- Reasons alternatives were rejected.

The explanation must reflect actual backend decisions.

Do not use fabricated reasoning or an LLM to invent explanations.

Use genuine rule-based reasoning, search traces and constraint results.

## 21. COMPLETE MISSION REPORT

Automatically generate a report when a mission completes or terminates.

Include:

- Mission identifier.
- Emergency location.
- Emergency category.
- Derived response priority.
- Selected ambulance.
- Resource allocation results.
- All search algorithm results.
- Selected response route.
- Selected hospital.
- Hospital selection explanation.
- Selected transport route.
- Replanning events.
- Total geographical distance.
- Estimated travel duration.
- Simulated mission duration.
- Final mission status.
- AI decision history.

Allow report viewing and export.

All report values must match actual backend results.

## 22. FLAGSHIP UNIVERSITY DEMONSTRATION

Create a reproducible demonstration named:

Autonomous AI Emergency Response — Islamabad

The demonstration must use actual geographical roads around Islamabad.

The instructor should be able to:

1. Open the application.
2. Report a simulated emergency.
3. Observe expert system analysis.
4. Observe automatic ambulance allocation.
5. Observe all five search algorithms execute.
6. Inspect the route comparison.
7. Observe automatic route selection.
8. Observe automatic ambulance dispatch.
9. Introduce a simulated road closure.
10. Observe automatic replanning.
11. Observe automatic hospital selection or revalidation.
12. Observe simulated hospital transport.
13. Inspect the completed mission report.
14. Inspect the actual Python and Prolog implementations.

The instructor must not need to manually perform intermediate AI decisions.

Provide a one-click demonstration scenario that executes genuine backend functionality rather than prerecorded results.

## 23. ACADEMIC COVERAGE

Preserve and verify all 13 instructional AI lab topics:

- Python Revision.
- Python Collections.
- BFS.
- DFS.
- IDS.
- UCS.
- A*.
- Hill Climbing.
- Genetic Algorithm.
- CSP.
- Introduction to Prolog.
- Complex Knowledge Base.
- Expert Systems.

Also verify:

- Intelligent agents.
- First Order Logic.
- Forward chaining.
- Backward chaining.
- Logical inference.
- Explainable decision-making.

Document how each topic participates in the autonomous emergency response architecture.

Do not claim every algorithm is required for every emergency.

Explain which algorithms operate during individual emergencies and which are used for multi-emergency optimization or academic comparison.

## 24. COMPLETE FUNCTIONAL AUDIT

Inspect and verify every existing and newly implemented functionality.

Create or update:

`docs/FUNCTIONAL_AUDIT.md`

For every feature, record:

- Expected behavior.
- Actual behavior.
- Implementation location.
- Input.
- Output.
- Verification evidence.
- Discovered issues.
- Applied fixes.
- Final status.

Use honest statuses:

- Verified working.
- Partially working.
- Broken.
- Missing.
- Not verified.
- Blocked by external dependency.

Repair all feasible issues.

Do not mark a feature complete simply because an API or button exists.

## 25. MANDATORY AUTOMATED TESTS

Add tests verifying:

- Automatic emergency analysis.
- Automatic ambulance selection.
- CSP constraint enforcement.
- Automatic execution of all five search algorithms.
- Correct route comparison.
- Objective-based route selection.
- Deterministic tie-breaking.
- Rejection of invalid routes.
- Automatic hospital selection.
- Automatic simulated dispatch.
- Dynamic replanning.
- Multiple emergency allocation.
- Optimization selection.
- Mission completion.
- Accurate final outputs.
- Failed mission handling.
- Execution timeout handling.
- Cancellation.
- Offline operation.
- City switching.
- Prevention of duplicate resource assignments.

Verify that the route selection engine does not always choose a hardcoded algorithm.

Verify that displayed results match actual backend outputs.

Run all existing regression tests.

## 26. MANDATORY CHROME VERIFICATION

Open the actual application in Chrome.

Execute a complete autonomous emergency mission.

Verify that after reporting an emergency:

- The user does not need to manually select an ambulance.
- The user does not need to manually select a search algorithm.
- The user does not need to manually select the final route.
- The user does not need to manually select a hospital.
- The simulated ambulance dispatches automatically.
- All algorithm results are clearly visible.
- Every AI decision is explained.
- A simulated road closure triggers automatic replanning.
- The mission completes with a clear report.

Inspect all workspaces visually.

Verify readability on a MacBook-sized display.

Capture screenshots and a recorded demonstration.

Do not declare completion based exclusively on automated tests.

## 27. SECURITY AND PERFORMANCE

Preserve all existing security controls.

Maintain:

- Localhost binding.
- Input validation.
- Restricted CORS.
- WebSocket origin validation.
- Prolog query allowlists.
- Source-code allowlists.
- Execution limits.
- Safe dataset management.
- Dependency security checks.
- Cancellation.
- Emergency simulation stop controls.

Optimize for MacBook Air M1 with 16 GB RAM.

Do not allow concurrent algorithm comparisons to freeze the frontend.

Use bounded computation, asynchronous processing and efficient geographical graph access.

Clearly distinguish real geographical data from simulated emergency conditions.

## 28. DEVELOPMENT PRIORITIES

Implement in this order:

Phase 1: Inspect existing functionality and create a Git checkpoint.

Phase 2: Implement the autonomous orchestration engine.

Phase 3: Integrate expert reasoning and automatic CSP resource selection.

Phase 4: Implement automatic multi-algorithm route calculation.

Phase 5: Implement genuine objective-based route selection.

Phase 6: Implement automatic hospital selection.

Phase 7: Integrate automatic simulated dispatch and replanning.

Phase 8: Implement clear AI decision outputs and route comparisons.

Phase 9: Improve the autonomous operations GUI.

Phase 10: Integrate multiple emergency optimization.

Phase 11: Complete functional audit and browser verification.

Phase 12: Complete regression testing, security checks and documentation.

Preserve the working application throughout development.

Do not prioritize unrelated features or geographical expansion over the autonomous workflow.

## 29. FINAL HANDOFF

Update:

- README.md.
- DEVELOPMENT_STATUS.md.
- docs/ARCHITECTURE.md.
- docs/FUNCTIONAL_AUDIT.md.
- docs/COMPLETION_AUDIT.md.
- docs/AI_LAB_TRACEABILITY.md.
- docs/DEMONSTRATION_GUIDE.md.
- docs/VIVA_PREPARATION.md.

Provide:

- Autonomous architecture documentation.
- Actual agent implementations.
- Complete decision-making workflow.
- Actual route comparison results.
- Actual screenshots.
- Recorded autonomous demonstration.
- Feature verification matrix.
- Test results.
- Security verification.
- Known limitations.
- Exact startup commands.
- Final local Git commit.

Keep the application running locally.

Do not push to a remote repository without explicit authorization.

## 30. FINAL ACCEPTANCE REQUIREMENT

The project must no longer behave like a collection of manually operated AI algorithms.

It must behave like an integrated autonomous AI emergency response decision-support system.

The user reports an emergency.

The AI analyzes the emergency.

The AI selects eligible resources.

The AI calculates and compares routes.

The AI selects the most suitable valid route.

The AI selects an eligible hospital.

The AI dispatches the simulated ambulance.

The AI monitors the mission.

The AI automatically replans when conditions change.

The AI explains every decision.

The AI generates the final mission report.

All decisions must originate from genuine Python algorithms, constraint satisfaction, logical reasoning and geographical data.

No hardcoded decisions.

No fake outputs.

No artificial city grids.

No cartoon environments.

No unnecessary manual decision-making.

Implement, run, inspect, test, debug and verify the complete autonomous workflow immediately.

Do not merely provide a plan.
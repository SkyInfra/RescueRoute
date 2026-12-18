# RESCUEROUTE AI V8 — AUTOMATIC MULTI-ALGORITHM ROUTE COMPARISON, BEST ROUTE HIGHLIGHTING AND AUTONOMOUS NAVIGATION

## 1. Current Project State

RescueRoute AI V7 is running locally.

Latest reported commit: `4fee8ac`.

The existing implementation reportedly supports autonomous emergency analysis, ambulance selection, hospital selection, five search algorithms, automatic dispatch and dynamic replanning.

However, the user requires a much clearer and more integrated automatic route planning experience.

Inspect the actual implementation before making changes. Reuse working backend components instead of unnecessarily rebuilding them.

## 2. Primary Requirement

Whenever an emergency is reported, the system must automatically:

1. Analyze the emergency.
2. Select an eligible ambulance.
3. Identify its current geographical location.
4. Identify the emergency destination.
5. Execute all five search algorithms.
6. Calculate geographical routes.
7. Display all algorithm results.
8. Compare the calculated routes.
9. Automatically select the most suitable valid route.
10. Highlight the selected route prominently.
11. Automatically dispatch the simulated ambulance.
12. Move the ambulance along the selected geographical route.
13. Monitor road conditions.
14. Automatically replan when required.

The user must not manually select an algorithm, ambulance, route or hospital during autonomous operation.

Reporting an emergency must initiate the entire workflow.

## 3. Automatic Multi-Algorithm Execution

Automatically execute the existing Python implementations of:

- Breadth First Search.
- Depth First Search.
- Iterative Deepening Search.
- Uniform Cost Search.
- A* Search.

Use identical origin, destination, geographical dataset and road-condition snapshots.

Do not require the user to click individual algorithm execution buttons.

Display the actual execution status of every algorithm:

- Waiting.
- Computing.
- Route found.
- No route found.
- Execution limit reached.
- Failed.
- Cancelled.

Use bounded computation and concurrency.

Do not indefinitely delay simulated ambulance dispatch while waiting for computationally expensive DFS or IDS executions.

Allow remaining comparisons to finish asynchronously when necessary, with clear pending indicators.

## 4. Real Geographical Route Visualization

Display the actual geographical routes calculated by the algorithms on the same MapLibre map.

Suggested route colors:

- BFS: Blue.
- DFS: Purple.
- IDS: Amber.
- UCS: Cyan.
- A*: Orange.
- Automatically selected route: Green.

Use distinguishable line styles and a clear map legend.

Every route must correspond to the actual road-edge sequence returned by its Python algorithm.

Do not generate artificial alternative routes.

If multiple algorithms produce identical geographical routes, group their labels and indicate that they returned the same solution.

Provide route visibility controls for inspection, but automatically display the comparison without requiring manual configuration.

## 5. Automatic Route Comparison

Create a prominent route comparison panel that automatically appears when emergency route planning starts.

Display one row for each algorithm.

Include:

- Algorithm name.
- Execution status.
- Geographical distance.
- Estimated travel time.
- Objective cost.
- Number of road edges.
- Nodes expanded.
- Actual computation time.
- Route validity.

Update each row when its actual backend result becomes available.

Keep the comparison visible during ambulance movement.

Do not hide the results inside another workspace or technical tab.

## 6. Intelligent Best Route Selection

Implement or refine the existing automated route decision engine.

The default emergency routing objective must be minimum estimated arrival time, subject to hard accessibility and configured safety constraints.

Evaluate every valid candidate using a consistent objective function.

Reject routes containing:

- Closed roads.
- Invalid geographical connections.
- Unsupported road segments.
- Violated hard constraints.
- Incomplete paths.

Automatically select the most suitable available route according to the actual objective values.

Use documented deterministic tie-breaking rules.

Do not always select A*.

Do not hardcode the winning algorithm.

Do not confuse algorithm computation time with ambulance travel time.

If multiple algorithms produce equally optimal routes, clearly display the tie.

When dispatch begins before every comparison finishes, identify the selected route as the best currently verified candidate. Reevaluate when additional results become available, without unnecessarily interrupting the mission.

## 7. Prominent Best Route Highlighting

Once the system selects a route:

- Highlight it using a thick green line.
- Add a high-contrast route outline.
- Reduce the opacity of non-selected routes.
- Automatically fit the map to the relevant route.
- Display the selected algorithm name.
- Display the selected route distance.
- Display estimated arrival time.
- Display the objective value.
- Display the reason for selection.

Provide a prominent result heading:

AI SELECTED ROUTE

The selected route must be immediately recognizable.

The user should not need to inspect technical logs to identify the result.

## 8. Explain the Automatic Decision

Automatically generate an explanation based on actual algorithm results.

For example:

"The system selected A* because it returned the lowest estimated travel cost among the valid candidate routes. UCS returned an equivalent route."

This is an illustrative explanation only.

Generate the actual explanation from real backend results.

Display:

- Which algorithms were evaluated.
- Which routes were valid.
- Which routes were rejected.
- Why the selected route was preferred.
- Whether another algorithm produced an equivalent solution.
- Whether any comparisons reached execution limits.

Provide an optional technical explanation containing actual algorithm metrics.

## 9. Automatic Ambulance Navigation

After selecting a valid response route, automatically dispatch the simulated ambulance.

Do not require the user to click a second Start Mission or Dispatch Ambulance button.

The ambulance must:

- Start from its actual simulated geographical position.
- Follow the selected road geometry.
- Move continuously along the route.
- Display its current geographical position.
- Display remaining distance.
- Display estimated remaining travel time.
- Reach the emergency location.
- Perform simulated patient pickup.
- Continue to the automatically selected eligible hospital.

Keep the selected route highlighted during movement.

Use the authoritative Python simulation state.

Do not implement fake frontend-only movement disconnected from the selected backend route.

## 10. Automatic Hospital Transport

After the ambulance reaches the emergency location:

- Revalidate the selected hospital.
- Evaluate eligible hospital candidates if necessary.
- Automatically execute route planning for hospital transport.
- Display the new multi-algorithm comparison.
- Automatically select the most suitable valid transport route.
- Highlight the selected route.
- Automatically continue ambulance movement.

Display separate results for:

Stage 1: Ambulance to emergency.

Stage 2: Emergency to hospital.

Do not require manual hospital or route selection.

## 11. Automatic Dynamic Replanning

If a simulated road closure or changed traffic condition invalidates the active route:

- Detect the affected road automatically.
- Safely pause or adjust simulated movement.
- Recalculate routes from the current ambulance position.
- Execute the relevant search algorithms automatically.
- Display updated route comparison results.
- Select the most suitable valid replacement route.
- Highlight the replacement route.
- Automatically resume simulated navigation.

Display the previous and updated route costs.

Explain why the route changed.

If no valid alternative exists, stop the simulated vehicle safely and display an understandable failure result.

Do not require the user to select a replacement route manually.

## 12. Clear Autonomous Operations GUI

Make the Autonomous Emergency Response workspace the main application experience.

Use a clean, map-first layout.

The interface should contain:

### Emergency Reporting

- Emergency location.
- Incident category.
- Essential incident information.
- Report Emergency button.

### Main Geographical Map

- Emergency marker.
- Ambulance marker.
- Hospital markers.
- All calculated candidate routes.
- Highlighted selected route.
- Actual simulated ambulance movement.

### Live AI Status

Clearly display the current stage:

Analyzing emergency.

Selecting ambulance.

Calculating routes.

Comparing algorithms.

Selecting best route.

Ambulance dispatched.

En route to emergency.

Transporting patient.

Replanning route.

Mission completed.

### Algorithm Comparison

Display all five algorithm results automatically.

### Selected Route

Display the recommended route and its actual metrics prominently.

### Mission Progress

Display remaining distance, estimated arrival time and current mission stage.

Avoid unnecessary dashboard cards, clutter, oversized sidebars and confusing technical controls.

Use readable typography and consistent visual hierarchy.

Preserve the existing real geographical map.

## 13. Complete Mission Output

When the mission completes, automatically display:

- Emergency location.
- Selected ambulance.
- Selected hospital.
- Algorithms evaluated.
- Selected response algorithm.
- Selected transport algorithm.
- Response route distance.
- Hospital transport distance.
- Total mission distance.
- Estimated travel duration.
- Simulated mission duration.
- Replanning events.
- Final mission status.
- Explanation of important AI decisions.

Allow the complete report to be exported.

Do not leave the application displaying an inactive map without a clear mission conclusion.

## 14. Preserve Academic Laboratory Mode

Keep the existing individual AI algorithm workspaces.

The instructor must still be able to manually inspect:

- BFS queue operations.
- DFS stack and backtracking.
- IDS depth limits.
- UCS cumulative costs.
- A* g(n), h(n) and f(n).
- Hill Climbing.
- Genetic Algorithm.
- CSP.
- Prolog.
- Expert systems.
- Actual Python source code.

However, manual algorithm selection must not be required in the autonomous emergency workflow.

## 15. Functional Verification

Personally test the following complete workflow in Chrome:

1. Open RescueRoute.
2. Select an emergency location.
3. Report the emergency.
4. Observe automatic ambulance selection.
5. Observe all five algorithms execute automatically.
6. Verify all actual route results appear.
7. Verify candidate routes appear on the geographical map.
8. Verify the system selects a route automatically.
9. Verify the selected route is clearly highlighted.
10. Verify the selection explanation is visible.
11. Verify the ambulance starts moving automatically.
12. Introduce a simulated road closure.
13. Verify automatic route recalculation.
14. Verify updated route comparison.
15. Verify automatic replacement route selection.
16. Verify simulated ambulance movement resumes.
17. Verify patient pickup.
18. Verify automatic hospital transport.
19. Verify final mission completion output.
20. Verify report export.

The user must not manually select any algorithm, route, ambulance or hospital during this demonstration.

## 16. Mandatory Correctness Tests

Add automated tests verifying:

- Emergency reporting automatically triggers route planning.
- All five algorithms execute without manual selection.
- Route results match backend outputs.
- Identical routes are correctly grouped.
- Invalid routes are rejected.
- Route selection uses actual objective values.
- Different scenarios can produce different winning algorithms or ties.
- Selected route highlighting matches the actual selected route.
- Automatic ambulance movement follows the selected road geometry.
- Dynamic replanning updates both backend state and GUI.
- Unreachable destinations are handled correctly.
- Execution limits are clearly displayed.
- Mission completion produces a visible final report.

Run all existing regression tests.

Preserve security controls and offline functionality.

## 17. Final Verification and Handoff

Update the functional audit, completion audit, demonstration guide and README.

Provide:

- Actual screenshots showing all five algorithm results.
- Screenshot showing the highlighted selected route.
- Screenshot showing automatic ambulance movement.
- Screenshot showing automatic replanning.
- Screenshot showing final mission output.
- Recorded complete autonomous demonstration.
- Actual route comparison measurements.
- Automated test results.
- Security verification.
- Known limitations.
- Final local Git commit.

Keep the application running locally.

Do not push to a remote repository without explicit authorization.

## 18. Final Instruction

The expected experience is simple:

The user reports an emergency.

The system automatically selects an ambulance.

The system automatically calculates routes using different AI algorithms.

The system displays all calculated routes and their results.

The system automatically identifies and highlights the most suitable route.

The simulated ambulance automatically follows that route.

The system automatically adapts to road disruptions.

The system completes the mission and displays a clear final output.

No unnecessary manual decision-making.

No hardcoded algorithm selection.

No fabricated results.

No artificial geographical routes.

No indefinite animations without understandable outputs.

Implement, inspect, test and verify this exact experience immediately.
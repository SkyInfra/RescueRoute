# RESCUEROUTE AI V5 — MANDATORY ALGORITHM EXECUTION, OUTPUT AND EXPLAINABILITY ENHANCEMENT

## 1. CRITICAL ADDITIONAL REQUIREMENT

The application must clearly demonstrate every Artificial Intelligence algorithm implemented in the project.

It is not sufficient to execute an algorithm internally, draw a route on the map, or display a generic success message.

The instructor must be able to observe:

- Which algorithm is executing.
- What problem it is solving.
- What input it receives.
- How it processes the input.
- Which data structures it uses.
- What decisions it makes.
- What intermediate results it produces.
- What final output it generates.
- Why the final output is useful.
- How the actual Python code produces the result.

Implement these requirements across all existing geographical workspaces.

Preserve all V5 multi-city functionality and security requirements.

## 2. UNIVERSAL ALGORITHM EXECUTION INTERFACE

Every algorithm must have a consistent execution interface containing:

### Input

- Algorithm name.
- Selected city.
- Problem description.
- Starting location.
- Destination or objective.
- Relevant algorithm parameters.
- Current geographical conditions.
- Applicable constraints.

Only display parameters relevant to the selected algorithm.

### Live Execution

- Current execution status.
- Current operation.
- Current iteration or search step.
- Actual runtime variables.
- Intermediate decisions.
- Relevant data structures.
- Visual geographical changes.
- Human-readable explanation.

### Final Output

- Execution status.
- Final solution.
- Actual measured metrics.
- Execution time.
- Solution quality.
- Relevant limitations.
- Human-readable conclusion.

Provide dedicated states for ready, running, paused, completed, failed, cancelled, unreachable and execution limit reached.

Do not display successful results when an algorithm fails.

## 3. ALGORITHM EXECUTION CONTROLS

Provide clearly visible controls:

- Run Algorithm.
- Pause Visualization.
- Resume Visualization.
- Next Step.
- Previous Step.
- Restart.
- Cancel.
- Reset.
- Playback Speed.
- View Python Code.
- View Complete Output.
- Export Results.

Distinguish actual algorithm computation from recorded trace playback.

Previous Step must replay an earlier recorded state rather than falsely reverse backend computation.

The user must be able to inspect intermediate and final results without restarting the entire mission.

## 4. DEDICATED BFS OUTPUT

Display the actual BFS execution:

- FIFO queue.
- Current node.
- Current search level.
- Discovered neighbors.
- Visited nodes.
- Parent relationships.
- Queue insertion and removal.
- Search expansion on actual geographical roads.

Final output must include:

- Path found or not found.
- Complete selected route.
- Number of road edges.
- Geographical distance.
- Nodes expanded.
- Unique nodes visited.
- Maximum queue size.
- Actual execution time.

Explain that BFS minimizes the number of graph edges, not necessarily geographical distance or travel cost.

## 5. DEDICATED DFS OUTPUT

Display:

- Stack or recursive call structure.
- Current node.
- Current search depth.
- Explored branches.
- Dead ends.
- Backtracking.
- Alternative branches.

Final output must include:

- Discovered route.
- Geographical distance.
- Number of road edges.
- Nodes expanded.
- Maximum search depth.
- Maximum stack size.
- Execution time.

Clearly explain that DFS does not guarantee a shortest or minimum-cost route.

## 6. DEDICATED IDS OUTPUT

Display:

- Current depth limit.
- Current iteration.
- Current node.
- Depth-limited search.
- Cutoff events.
- Backtracking.
- Increasing depth limits.
- Repeated node exploration.

Provide a visible iteration history.

Final output must include:

- Successful depth limit.
- Total iterations.
- Total node expansions, including repeated expansions.
- Unique nodes visited.
- Final route.
- Execution time.
- Termination reason.

Use bounded real geographical subgraphs to keep demonstrations responsive.

## 7. DEDICATED UCS OUTPUT

Display:

- Priority queue.
- Current node.
- Edge movement cost.
- Cumulative route cost.
- Candidate paths.
- Cost comparisons.
- Updated minimum-cost values.

Final output must include:

- Minimum-cost route.
- Selected cost objective.
- Total objective cost.
- Geographical distance.
- Estimated travel time.
- Nodes expanded.
- Maximum frontier size.
- Execution time.

Clearly distinguish distance, time and hazard-adjusted cost.

## 8. DEDICATED A* OUTPUT

Display actual calculations for every relevant expansion:

- Current node.
- g(n): accumulated actual cost.
- h(n): estimated remaining cost.
- f(n): combined estimated total cost.
- Candidate neighboring nodes.
- Priority queue.
- Selected next node.
- Reason for selection.

Provide an interactive candidate-node table showing actual g, h and f values.

Highlight the candidate selected by the real Python implementation.

Final output must include:

- Selected route.
- Total geographical distance.
- Estimated travel time.
- Total objective cost.
- Nodes expanded.
- Unique nodes visited.
- Maximum frontier size.
- Execution time.
- Heuristic used.
- Applicable optimality conditions.

Compare final objective cost against UCS in deterministic verification scenarios.

Do not claim that A* always explores fewer nodes than UCS.

## 9. HILL CLIMBING OUTPUT

Use actual geographical emergency locations.

Display:

- Initial visiting sequence.
- Initial geographical route.
- Initial objective cost.
- Generated neighboring solutions.
- Swap operations.
- Candidate cost.
- Accepted improvements.
- Rejected candidates.
- Current best solution.
- Termination reason.

Provide a before-and-after geographical route comparison.

Display a convergence graph based on actual iteration results.

Final output must include:

- Initial route.
- Final route.
- Initial cost.
- Final cost.
- Absolute improvement.
- Percentage improvement.
- Number of iterations.
- Accepted improvements.
- Execution time.
- Local optimum or other termination reason.

Do not claim global optimality.

## 10. GENETIC ALGORITHM OUTPUT

Create a dedicated evolutionary execution workspace.

Display:

- Chromosome representation.
- Initial population.
- Fitness function.
- Individual fitness values.
- Selected parents.
- Crossover operation.
- Generated offspring.
- Mutation operation.
- Survivor selection.
- Elitism.
- Current generation.
- Best chromosome.
- Best geographical route.

Use actual chromosome values from Python.

Provide step-by-step visualization of parent chromosomes producing offspring.

Display actual generation statistics:

- Best fitness.
- Average fitness.
- Worst fitness.
- Best route cost.

Final output must include:

- Initial best solution.
- Final best solution.
- Optimized visiting sequence.
- Initial cost.
- Final cost.
- Percentage improvement.
- Generations executed.
- Population size.
- Mutation rate.
- Crossover rate.
- Random seed.
- Execution time.

Do not fabricate evolutionary operations or guarantee improvement.

## 11. CSP OUTPUT

Create a clear resource allocation execution interface.

Display:

- Variables.
- Domains.
- Constraints.
- Available rescue vehicles.
- Emergency requirements.
- Candidate assignments.
- Constraint checks.
- Rejected assignments.
- Reasons for rejection.
- Forward checking.
- Backtracking.
- Accepted assignments.

Use a readable assignment table.

Final output must include:

- Satisfiable or unsatisfiable status.
- Final emergency-to-vehicle assignments.
- Unassigned emergencies where applicable.
- Constraints satisfied.
- Constraint violations.
- Backtracking count.
- Assignments attempted.
- Execution time.

Never display an invalid assignment as a successful solution.

## 12. PROLOG OUTPUT

Display genuine SWI-Prolog execution.

Provide:

- Relevant knowledge base facts.
- Applicable rules.
- Actual query.
- Predicate arguments.
- Variable bindings.
- Unification results.
- Recursive relationships.
- Multiple solutions.
- Backtracking where observable.

Final output must clearly display:

- Query success or failure.
- Actual returned solutions.
- Variable bindings.
- Relevant geographical entities.
- Execution time.

Maintain all existing Prolog security restrictions.

Do not allow arbitrary system command execution.

## 13. EXPERT SYSTEM OUTPUT

Create an explainable inference workspace.

Display:

- Initial facts.
- Working memory.
- Applicable rules.
- Fired rules.
- Newly derived facts.
- Inference sequence.
- Final conclusion.

For forward chaining, show the progression from facts to conclusions.

For backward chaining, show the target goal, required subgoals and supporting facts.

Provide a visual inference tree.

Final output must include:

- Recommendation.
- Supporting facts.
- Applied rules.
- Inference method.
- Explanation.
- Unresolved conditions where applicable.

Provide a prominent "Why this decision?" action.

All conclusions must originate from genuine inference.

The expert system must remain an educational decision-support prototype.

## 14. LIVE GEOGRAPHICAL VISUALIZATION

Every geographical search algorithm must visibly operate on actual road geometry.

Display:

- Current road intersection.
- Explored road segments.
- Frontier road segments.
- Selected candidate.
- Rejected or closed roads.
- Final calculated route.

Provide a synchronized execution panel beside the geographical map.

When the algorithm selects a road segment, highlight the corresponding geographical segment.

When a search step changes, update the displayed runtime values.

The map, execution trace and explanation must remain synchronized.

Do not return to artificial grids or cartoon environments.

## 15. CLEAR FINAL RESULTS PANEL

After every algorithm finishes, automatically display a prominent final results panel.

The panel must contain:

- Algorithm name.
- Problem solved.
- Input summary.
- Final solution.
- Actual execution metrics.
- Visual result.
- Plain-English explanation.
- Relevant limitations.

The user must not need to scroll through technical logs to find the result.

Keep the final output visible until the user dismisses it or begins another execution.

Allow the user to expand technical details when required.

## 16. ALGORITHM COMPARISON WORKSPACE

Allow the user to compare BFS, DFS, IDS, UCS and A* using identical geographical inputs and road conditions.

Display actual comparative metrics:

- Path found.
- Path edge count.
- Route distance.
- Estimated travel time.
- Objective cost.
- Nodes expanded.
- Unique nodes visited.
- Maximum frontier size.
- Execution time.
- Termination reason.

Provide:

- Side-by-side geographical route visualization.
- Comparison table.
- Bar charts.
- Synchronized search playback.
- Automatically generated explanations based on measured results.

Do not use fabricated benchmark data.

Use consistent metric definitions across algorithms.

Do not declare an algorithm superior without specifying the comparison criterion.

## 17. PYTHON CODE INSPECTOR

Every algorithm execution must provide access to its actual Python or Prolog implementation.

Display:

- Source filename.
- Function name.
- Actual source code.
- Relevant code section.
- Current execution event.
- Runtime values.
- Explanation of the relevant logic.

Support split-screen presentation with the geographical map on one side and code on the other.

Use actual instrumented execution events.

Do not highlight arbitrary code lines and claim they correspond to runtime execution.

Maintain source-file allowlists.

## 18. ALGORITHM EXECUTION HISTORY

Implement local execution history.

For each execution, record:

- Execution identifier.
- Algorithm.
- Selected city.
- Dataset version.
- Input parameters.
- Road conditions.
- Random seed where relevant.
- Start and completion time.
- Final status.
- Final solution.
- Measured metrics.

Allow the user to:

- View previous executions.
- Compare results.
- Replay recorded traces where available.
- Export results as JSON or CSV.
- Delete execution history.

Bound trace storage and avoid unnecessary personal location retention.

## 19. PRESENTATION MODE

Create a dedicated university presentation mode.

Use:

- Large readable algorithm names.
- Large output values.
- Clear geographical routes.
- Prominent execution controls.
- Simple explanations.
- Minimal navigation.
- Fullscreen support.
- High-contrast visualizations.

The instructor should understand the current algorithm and its output from a classroom projector.

Do not hide important outputs behind multiple tabs.

Provide a guided sequence covering all required AI laboratory concepts.

## 20. ACADEMIC TRACEABILITY

Preserve all 13 instructional topics from the CSC 462 AI Lab Manual.

For each topic, document:

- Algorithm or concept.
- Actual implementation file.
- Input.
- Intermediate execution.
- Final output.
- Practical application.
- Interactive demonstration.
- Correctness test.
- Verification evidence.

Update the existing AI lab traceability matrix.

## 21. OUTPUT ACCURACY AND SECURITY

All displayed results must originate from genuine backend execution.

Do not use:

- Hardcoded metrics.
- Randomly generated benchmark results.
- Fake execution traces.
- Prerecorded successful outcomes.
- Fabricated geographical routes.
- Simulated runtime values presented as actual measurements.

Measure algorithm computation time independently of animation playback time.

Clearly label estimated travel times and simulated emergency conditions.

Preserve input validation, execution limits, cancellation, source allowlists, Prolog restrictions and WebSocket security.

## 22. MANDATORY ACCEPTANCE TESTS

For every algorithm:

1. Select a valid input.
2. Run the actual implementation.
3. Verify live execution events.
4. Verify geographical or logical visualization.
5. Verify final output.
6. Verify output accuracy against the backend.
7. Verify pause and replay controls.
8. Verify failure handling.
9. Verify code inspector access.
10. Verify result export.

Test unreachable routes, unsatisfiable CSP problems, unsuccessful Prolog queries, execution limits and cancelled operations.

Run all existing backend and frontend regression tests.

Inspect every algorithm workspace in Chrome.

Capture screenshots showing actual execution and final output.

## 23. FINAL HANDOFF

Provide:

- Updated application.
- Screenshots of every algorithm's final output.
- Recorded algorithm demonstrations.
- Actual benchmark results.
- Updated academic traceability matrix.
- Updated demonstration guide.
- Updated viva preparation guide.
- Test results.
- Security verification.
- Known limitations.
- Final local Git commit.

Keep the application running locally.

Do not push to a remote repository without authorization.

## 24. FINAL INSTRUCTION

The purpose of this enhancement is to make the artificial intelligence visible, understandable and academically verifiable.

The instructor must be able to select any algorithm, provide input, observe its execution, inspect the actual Python code and clearly understand its final output.

Do not merely add additional statistics cards.

Build a complete interactive algorithm execution and results experience connected to the existing real-world geographical emergency response system.

Implement, run, inspect, test and verify these requirements immediately.
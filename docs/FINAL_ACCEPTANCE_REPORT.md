# RescueRoute AI final acceptance report

The audit started from V8 commit `a2c39b0`. It used the installed OpenStreetMap road graph and mapped facilities. Emergencies, responder availability, hospital capability and capacity, traffic, closures and patient transport are simulated. The project demonstrates CSC 462 algorithms in an educational environment.

**Module totals**

| VERIFIED | PARTIALLY VERIFIED | FAILED | NOT VERIFIED | BLOCKED | Total |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 11 | 1 | 0 | 0 | 0 | 12 |

The matrix covers the 12 requested modules and representative valid and invalid paths. Optional online providers and exhaustive combinations of UI inputs fall outside this final verification. [Evidence index](../artifacts/acceptance/README.md)

| Module | Expected and observed behavior | AI and implementation | Automated and Chrome evidence | Visible result and known limitations | Status |
| --- | --- | --- | --- | --- | --- |
| 1. Emergency reporting | A single report with a mapped point creates a simulation. Chrome submitted Park Road coordinates. Python validates the region and road snap. | Pydantic input validation and a spatial road lookup in `EmergencyReport`, `Dispatch.prepare` and `Dataset.snap`. | Flagship Chrome report request, accepted coordinates and started simulation. Existing Python invalid-coordinate and unknown-region checks. | The form shows the chosen point and diagnosis begins automatically. The report must be within the active extract and within 250 m of a road vertex. | VERIFIED |
| 2. Intelligent emergency analysis | Reported category and conditions derive a priority, resource requirement and traceable proof. Ordinary and immediate-danger inputs derived moderate and critical priorities. | Forward chaining and backward proof in `agents/dispatch_policy.py::analyze` and the `expert_system` package. | Flagship report contains the facts and rule evidence. Concurrent-report Chrome test compared both derived priorities, with the critical result visible. | Priority and equipment are visible above the timeline. Rules are educational. | VERIFIED |
| 3. Automatic ambulance allocation | Select an eligible ambulance and exclude reserved vehicles. Chrome held one active report and assigned the next to a different vehicle. | CSP domain construction and forward checking in `dispatch_policy.allocate_unit`, `algorithms/csp.py::assign_domains` and `DispatchService.launch`. | Chrome observed `medic_04` and `medic_01` on separate reports. Python checked capacity, reserved resources and an unsatisfied allocation. | The operator sees the assigned unit and can expand the timeline for reasons. Per-session reservations are simulated. | VERIFIED |
| 4. Automatic multi-algorithm planning | Five bounded searches use one directed road snapshot. The flagship and hospital transfer returned five results. | BFS, DFS, IDS, UCS and A* via `dispatch_routing.compare_routes` and `algorithms/search.py`. | Python progress, unreachable and execution-limit checks. Chrome compared backend route status, edge count and expansions with all five result rows. | The table is automatic. IDS can reach a depth limit and raw tracing is bounded. | VERIFIED |
| 5. Live algorithm comparison | Show actual metrics and group identical paths. Chrome found two path groups and tested the candidate visibility toggle. | Directed edge-sequence grouping in `dispatch_routing.summarize`, `AutonomousRoutes.tsx` and `GeoMap.tsx`. | Chrome checked five rows, two rendered groups, a route toggle and unchanged selected edges. Frontend component test exercised pending, cancelled, unreachable and execution-limited rows. | Five results are visible at 1280 × 800. The narrow table supports horizontal scrolling. | VERIFIED |
| 6. Intelligent best route selection | Choose the minimum validated objective and explain ties. The flagship selected A* among four tied results. | Validity checks and deterministic selection in `dispatch_routing.valid_route` and `choose_route`. | Python rejected invalid edges and verified a BFS winner for the edge-count objective. Chrome matched the green line to the exact selected edges and read the tie explanation. | The highlighted card reports travel estimate and objective. The policy compares only validated candidates returned within the current budgets. | VERIFIED |
| 7. Autonomous ambulance navigation | Dispatch after planning, move along selected geometry, then pick up and proceed to the destination. | Simulated road interpolation in `geography/mission.py::Mission.tick` and `locate`, coordinated by `AutonomousMission`. | Chrome matched the changed marker position to real backend motion and checked the pickup event and terminal distance. | The map and readout show movement, remaining distance and location. Motion reflects simulation time. | VERIFIED |
| 8. Dynamic replanning | Reprice or reroute after a material simulated change. Chrome’s closure changed both the comparison ID and drawn path, then the vehicle continued. | Route validation and directed replanning in `AutonomousMission.disrupt`. | [Closure recording and measurements](../artifacts/acceptance/README.md). Python checked heavy traffic, safe hold on an occupied closed segment and reopening. | Prior and replacement routes and estimates are visible. The main offline recording demonstrates closure. Traffic repricing was checked in Python. | VERIFIED |
| 9. Intelligent hospital selection | Find a reachable mapped hospital that satisfies simulated constraints, then revalidate at pickup. | Bounded uniform-cost access search and SWI-Prolog `eligible_transport/2` in `dispatch_policy.select_hospital` and `knowledge_base/rules.pl`. | Flagship Chrome recorded both selection and revalidation. The export contains Prolog bindings and Islamabad Medical Complex as destination. | The report identifies the site and the reason. Hospital capacity and availability are simulated per incident with no shared bed occupancy model. | VERIFIED |
| 10. Multiple emergency optimization | Compare actual costs, respect compatibility and show how optimized visits execute. Chrome completed three automatically sequenced visits and separately exercised mixed-priority concurrent allocation and the rejection of a mixed-priority batch. | `optimize_dispatch` compares Hill Climbing and seeded GA. `DispatchService.publish` advances the admitted sequence and preserves supervision speed. | [Recorded sequence and exact results](../artifacts/acceptance/README.md). Both methods returned 378.364857 s from 450.738026 s. The urgent-containing sequence was rejected with HTTP 422. | Initial order, optimized order, costs, method, current stop and completion appear in the GUI. The regional sequence retains its reservation until complete or stopped. Priority classification and reservation work. System-wide queue ordering and preemption are outside the implementation. | PARTIALLY VERIFIED |
| 11. Interactive AI laboratory | Execute the individual algorithms, inspect source and inputs, and read final outputs. | `algorithms/`, `expert_system/`, `knowledge_base/`, `geography/scenario.py` and React workspaces. | Chrome executed the five searches, both optimizers, CSP, Prolog eligibility, recursive reachability, recommendations, forward chaining and backward proof. [Academic coverage and exact outputs](AI_LAB_TRACEABILITY.md) | Results appear before replay. The proof, trace and source are available from each workspace. Representative inputs and the IDS cutoff were checked. | VERIFIED |
| 12. Intelligent mission reporting | A finished mission records both legs, replanning and the measured total, then exports them. | `Dispatch.snapshot`, SQLite persistence in `storage` and the Autonomous report view. | Chrome exported a completed report with 4,308.10 m, 408.92 simulated seconds and the route evidence. Multi-stop Chrome checks also captured all three terminal visit reports. | The final outcome and JSON export are visible. Each on-site visit has its own terminal report. | VERIFIED |

## Presentation and verification

Use the [ten-minute walkthrough](DEMONSTRATION_GUIDE.md) and [viva notes](VIVA_PREPARATION.md). The [completion audit](COMPLETION_AUDIT.md) has the command results and timing. The [functional audit](FUNCTIONAL_AUDIT.md) retains the wider control inventory and prior gaps.

## Multi-emergency enhancement

The acceptance baseline `f94fcb0` is preserved at `rescueroute-acceptance-checkpoint`. The original matrix remains an audit of that baseline. The enhancement extends reporting, rules, CSP allocation, per-vehicle routing, simulation, and the incident report.

| Area | Implementation and evidence | Status |
| --- | --- | --- |
| Classification and clarification | `response_rules.py` defines educational observations and policy rules shared by forward and backward chaining and the allowlisted SWI-Prolog `inferred_response/2` predicate. Python tests cover all supported categories and clarification when the facts provide no applicable response. | VERIFIED |
| Multi-resource assignment and partial status | `allocate_resources` builds per-task domains using availability, equipment, capacity, reachability, road class and response time. The exclusive CSP keeps simultaneous tasks from sharing vehicles. Chrome exercises fire plus medical, collapse plus rescue, and an unavailable fire engine. | VERIFIED |
| Vehicle routes and incident outcomes | `AutonomousMission` reuses the five searches and road-following simulator for each responder. Chrome checks separate route views, simultaneous movement, an independent replan, hospital arrival, and symbolic fire and rescue completion. | VERIFIED |
| Regional scheduling | The service serializes assignment in a region, reserves all active responders, and protects the on-site sequence's vehicle. An independent report can use another compatible vehicle while an on-site sequence runs. The application derives priorities and uses explicit admission limits. Global preemption and an automatic retry queue remain outside the implementation. | PARTIALLY VERIFIED |

See the [multi-emergency evidence](../artifacts/multi-response/README.md) and [functional audit](FUNCTIONAL_AUDIT.md) for observed scenarios and check results.

## Live geographical search enhancement

The implementation builds on local commit `e2af653`. Each allocated responder automatically runs BFS, DFS, IDS, UCS and A* against one directed graph snapshot per calculation. The comparison records the vehicle, endpoints, dataset version, road restrictions, closures, traffic and penalties that were in effect.

| Area | Implementation and check |
| --- | --- |
| Geographical replay | Source-linked Python events supply points, directed road IDs, frontier snapshots and costs. The browser draws the recorded events over the stored OpenStreetMap roads. Combined, individual and synchronized two-map inspection use the same playback clock. |
| Decisions and outputs | The final table reports distance, travel estimate, cost, edge count, expanded and unique visited nodes, peak frontier, computation time and termination. The charts use the same values. The green selected route follows the existing objective and tie-breaking policy. |
| Vehicle independence | The selected responder determines the visible trace and metrics. The dispatch and road-following simulation proceed while playback is paused. Road changes create separate comparison records for affected responders. |
| Bounded recording | Chrome can observe live waiting and computing states when a poll catches them. Map animation replays recorded events. Each trace retains up to 96 initial events. IDS also retains up to 34 later depth iterations and their first available cutoffs. Full search metrics and selected route geometry remain available when the trace is truncated. |

[Chrome evidence and regression logs](../artifacts/live-exploration/README.md) · [Completion audit](COMPLETION_AUDIT.md)

## University submission refinement

The map-first command workspace now uses the Deep Navy and Rescue Orange presentation theme. The command bar reports regional active incidents and simulated responder availability from the same reservation state used by dispatch. The incident briefing reads the backend’s observed facts, inferred capabilities and assigned resources. Map responder symbols identify resource type, show heading, and can select a responder’s comparison. The Reports workspace opens saved autonomous outcomes and downloads their original JSON.

| Module group | Final verification scope |
| --- | --- |
| Intake, analysis and allocation | Typed incident report, valid and missing capability outputs, separate medical, fire and rescue roles, and concurrent regional reservations. |
| Search, comparison and best route | Five genuine searches, snapshot-specific metrics, directed route geometry, bounded replay, source lines and deterministic tie handling. |
| Navigation, replanning and transport | Automatic scene and hospital navigation, independent replacement routes, road status and historical measurements. |
| Optimization, laboratory and reporting | Both visit-order optimizers, CSP, recursive Prolog, forward/backward reasoning, local archive and report export. |

The application remains a classroom simulation with limited installed map coverage, regional reservations, bounded replay, modelled ETAs and no system-wide priority queue or automatic retry.

[Final screenshot and measurement evidence](../artifacts/final-report/evidence-manifest.md) · [A4 submission PDF](../deliverables/SP25-BSE-024_SP25-BSE-025_RescueRoute_AI_Final_Project_Report.pdf)

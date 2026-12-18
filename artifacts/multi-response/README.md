# Multi-emergency Chrome evidence

The seven cases ran in Chrome against an isolated local service and database. The browser blocked external requests. Route geometry and mapped facilities came from the cached OpenStreetMap extract. Responder staging, operations and hospital capacity are simulated.

- [Complete offline recording](offline-demonstration.webm)
- [Measurements by vehicle and incident](measurements.json)
- [Exact backend scenario responses, compressed JSON](scenario-results.json.gz)
- [Partial mission report exported in Chrome](partial-mission.json)
- [Regression results and dependency advisories](verification.txt)

| Scenario | Evidence |
| --- | --- |
| Medical emergency | [Completed transport](01-medical-complete.png) |
| Building fire without reported injuries | [Fire brigade comparison](02-fire-route.png) · [Simulated firefighting completion](02-fire-complete.png) |
| Road accident with injuries | [Ambulance dispatch](03-injury-dispatch.png) |
| Accident with active fire and injuries | [Ambulance and fire brigade dispatch](04-combined-dispatch.png) |
| Collapse with trapped injured people | [Medical and specialized rescue](05-collapse-rescue.png) |
| Combined event and road closure | [Independent replacement comparison](06-independent-replanning.png) |
| Fire brigade already reserved | [Partial response and missing capability](07-missing-firefighting.png) |

[Demonstration instructions](../../docs/DEMONSTRATION_GUIDE.md) · [Acceptance report](../../docs/FINAL_ACCEPTANCE_REPORT.md)

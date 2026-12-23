# Architecture and Test Relationships

Architecture and test planning were revised together. The table records concerns that changed the design.

| Test or risk concern | Architectural consequence |
| --- | --- |
| Duplicate charges under concurrent generation (NFR-CC-01, BR-01) | Unique index on contract and billing period; generation treats a uniqueness conflict as a skipped duplicate rather than a second charge |
| Concurrent confirm and cancel (NFR-CC-02) | Charge version check and billing-state guard inside one transaction |
| Duplicate collection results (NFR-ID-01, BR-09) | Unique processor result identifier; result application is a separate operation from submission |
| Partial batch confirmation (BR-18) | One transaction for the whole selected batch |
| Historical snapshots (BR-10) | Charge stores snapshot columns; tests update customer data and reread the charge |
| Time-dependent eligibility (BR-04, BR-05) | Clock injected into application services |
| Deterministic processor outcomes (NFR-TE-01) | Processor port with a test fake and a console-driven simulator |
| Authorization bypass (NFR-SE-02) | Role check in the confirmation application service, plus a system test that posts confirmation as an operator |
| Domain testability (NFR-MA-01) | Eligibility, money, and transitions implemented without Next.js imports |
| Failed result recording (NFR-RE-01) | Result application commits request state, charge collection state, idempotency key, and history together |
| Reproducible tests (NFR-DV-01) | Temporary database per integration test; no shared mutable fixture database |

## Design revisions caused by test planning

1. Collection result handling was separated from submission after identifying duplicate-delivery tests. A single submit-and-settle function would have made duplicate results hard to express.
2. Batch confirmation was specified as atomic after the failure-mode review showed that a partial batch would violate the manager’s confirmation intent.
3. Charge generation was given a per-contract transaction after deciding that a period run should be safely repeatable.
4. The clock became an explicit dependency after eligibility tests needed period-boundary dates without changing the machine clock.

# ADR-005: Simulated Payment Processor

- Status: Accepted
- Date: 2026-12-23

## Problem

Collection must be submitted to an external processor and results must be recorded idempotently. Real payment networks are out of scope. Tests and demonstrations still need deterministic success, failure, delay, and duplicate delivery.

## Constraints

- CON-01 forbids real payment integration
- FR-COL-07 and BR-09 require duplicate results to be harmless
- NFR-TE-01 requires deterministic test outcomes without network access
- Business state must remain distinct from technical call state

## Alternatives considered

| Alternative | Summary |
| --- | --- |
| A. In-process simulator with an explicit submit and result contract | No network dependency; outcomes can be controlled |
| B. Separate local HTTP stub service | Closer to a network boundary, extra process to run and test |
| C. Immediate synchronous success or failure inside the submit action | Simpler, but collapses submission and result into one step and weakens the obligation versus attempt model |

## Decision

Implement an in-process simulated processor behind the contract in [docs/diagrams/integration.md](../diagrams/integration.md).

Submission creates a pending collection request and asks the simulator to accept it. The result is applied through the same result handler used for duplicate delivery. In automated tests, the simulator is instructed to succeed, fail, or withhold a result. In the operator interface, a simulator console can deliver success, failure, or a repeated previous result so the workflow is visible.

A separate HTTP stub was rejected because the educational risk is duplicate and delayed results, not network protocol detail. Immediate settlement inside submit was rejected because it hides the pending state and the retry path.

## Consequences

- The application can demonstrate pending, failed, retried, and collected charges.
- Tests do not depend on timing or external services.
- Replacing the simulator with a real gateway later would require a new adapter and a new security review. That replacement is outside the current decision.

## Reconsider when

- A sandbox payment provider becomes an explicit requirement
- Result delivery must cross a process boundary for operational reasons

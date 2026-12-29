# Stage 5: Test Strategy and Execution Design

## Test levels

| Level | Verification objective | Examples |
| --- | --- | --- |
| Unit | Domain rules with no database or framework | Money parsing, eligibility, amount selection, state transition guards |
| Integration | Application services, transactions, constraints, and idempotency against SQLite | Generation uniqueness, batch confirmation rollback, duplicate result delivery |
| System | HTTP behavior of authentication, authorization, and page workflows | Unauthenticated redirect, operator confirmation refusal |
| End-to-end | A small number of browser workflows that prove the UI is wired to the same rules | Manager confirms a charge and operator submits collection |

Tests are placed at the lowest level that can observe the failure. Browser tests are reserved for wiring and confirmation of consequential operations, because the essential rules are already checked at unit and integration level.

## Environments

| Environment | Purpose |
| --- | --- |
| Nix development shell | Local unit, integration, and system tests |
| Temporary SQLite file per integration test | Isolation |
| Running local application | System and exploratory checks |

No shared remote test environment is required.

## Test data

- Unit tests construct domain values directly.
- Integration tests create customers, contracts, and users through application services or fixtures in an empty database.
- Seed data for manual exploration is separate from automated test databases.
- Tests do not depend on execution order.

## External system simulation

Automated tests use a processor fake that can:

- accept a submission and withhold the result
- deliver success
- deliver failure with a reason
- redeliver a previous result identifier

No network call is made.

## Isolation and determinism

- Each integration test receives a fresh database.
- The clock is fixed or explicitly advanced.
- Processor result identifiers are assigned by the test.
- Tests do not use random sleeps.

## Automation

Essential perspectives are automated with Vitest for unit and integration tests, and with HTTP-level system tests against the application services or route handlers. A small end-to-end check may use the running server. The command is documented in the development guide.

## Entry and exit criteria

**Entry:** The slice under test has identified requirements, rules, and perspectives.

**Exit for a slice:** Essential perspectives for that slice pass, and failing tests are not waived by marking the feature complete.

**Exit for the project:** Essential perspectives pass, the simulated collection workflow works end to end, and the traceability matrix links requirements to verification.

## Coverage expectations

Coverage is measured by perspective and requirement, not by a line-percentage target. Every essential perspective must have at least one automated check. Line coverage may be inspected to find untested modules, but a high percentage does not replace a missing business rule test.

## Regression strategy

The full automated suite runs before a slice is considered complete. A change to eligibility, money, confirmation, or collection reruns the related unit and integration tests. Diagrams and the traceability matrix are updated when behavior changes.

## Test conditions derived for essential rules

| Condition ID | Perspective | Condition |
| --- | --- | --- |
| TCND-01 | TP-016 | Generate the same period twice |
| TCND-02 | TP-017 | Generate the same period from two concurrent operations |
| TCND-03 | TP-041 | Contract starts on the last day of the period |
| TCND-04 | TP-041 | Contract starts on the day after the period ends |
| TCND-05 | TP-011 | Amount revision effective on the first day of the period |
| TCND-06 | TP-011 | Amount revision effective on the second day of the period |
| TCND-07 | TP-023 | Batch contains one cancelled charge |
| TCND-08 | TP-021 | Modify a confirmed charge |
| TCND-09 | TP-026 | Submit an unconfirmed charge |
| TCND-10 | TP-029 | Deliver a failure result |
| TCND-11 | TP-030 | Retry after failure |
| TCND-12 | TP-031 | Deliver the same success result twice |
| TCND-13 | TP-005 | Rename a customer after confirmation and reread the charge |
| TCND-14 | TP-002 | Operator posts confirmation |
| TCND-15 | TP-042 | Create a charge modification with amount 0 |

These conditions are implemented as automated tests during the corresponding feature slices. Test case identifiers in the suite use the condition or perspective identifier where practical.

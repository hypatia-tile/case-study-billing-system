# Stage 1: Test Perspectives

This stage identifies what must be verified. It does not yet define individual test cases or select test design techniques.

Perspectives were derived from business objectives, functional requirements, business rules, domain invariants, state transitions, non-functional requirements, workflows, architectural decisions, and failure modes.

## Customer and access

| ID | Perspective | What could go wrong | What must remain true |
| --- | --- | --- | --- |
| TP-001 | Unauthenticated access is refused | A visitor opens billing pages or posts a business action | No business data is read or changed without a session |
| TP-002 | Operator cannot confirm charges | An operator confirms a charge by using the manager URL or posting the action | Charge remains unconfirmed |
| TP-003 | Customer registration stores a unique reference | Two customers receive the same reference | The second registration is rejected |
| TP-004 | Customer search finds records by reference, name, and status | Search misses an existing customer or returns unrelated records | Results match the query and status filter |
| TP-005 | Customer update changes current data only | Updating a name rewrites an existing charge snapshot | Historical charge name stays unchanged |
| TP-006 | Deactivation preserves history | Deactivation deletes contracts or charges | Historical records remain readable |
| TP-007 | Deactivation is refused while a contract is active | Customer becomes inactive while billing could continue | Customer stays active and the error is visible |

## Contracts

| ID | Perspective | What could go wrong | What must remain true |
| --- | --- | --- | --- |
| TP-008 | Contract creation requires an active customer | A contract is created for an inactive customer | No contract is stored |
| TP-009 | Contract dates must be coherent | End date precedes start date | Creation or termination is rejected |
| TP-010 | Amount revision does not rewrite existing charges | A new recurring amount changes an already generated charge | Existing charge amount stays as snapshotted or as explicitly edited while unconfirmed |
| TP-011 | Amount effective date selects the billed amount | A mid-period revision changes the current period unexpectedly | Period amount follows the revision effective on the first day of the period |
| TP-012 | Termination stops future eligibility | A terminated contract is billed for a later period | No new charge is generated after the contract no longer overlaps the period |
| TP-013 | Termination does not erase existing charges | Termination cancels or deletes charges already generated | Existing charges remain reviewable or payable according to their own state |

## Billing generation and review

| ID | Perspective | What could go wrong | What must remain true |
| --- | --- | --- | --- |
| TP-014 | Eligible contracts receive one unconfirmed charge | An eligible contract is missed | The charge exists and appears in review |
| TP-015 | Ineligible contracts are not charged | A future, expired, or inactive-customer contract is billed | No charge is created |
| TP-016 | Repeated generation does not duplicate charges | A second run creates another charge for the same contract and period | At most one charge exists |
| TP-017 | Concurrent generation does not duplicate charges | Two runs insert the same contract and period | Uniqueness holds |
| TP-018 | Missing expected charges are visible | Operators cannot see eligible contracts that have no charge | Review lists those contracts |
| TP-019 | Unconfirmed charges can be modified | An operator cannot correct an amount before confirmation | Amount and description change and history records the modification |
| TP-020 | Unconfirmed charges can be cancelled | A mistaken charge remains billable | Charge becomes cancelled and cannot be confirmed |
| TP-021 | Confirmed charges cannot be edited or cancelled | A confirmed amount is overwritten | The operation is rejected and the confirmed values remain |
| TP-022 | Manager can confirm one charge | Confirmation fails for a valid unconfirmed charge | Charge becomes confirmed and outstanding |
| TP-023 | Batch confirmation is atomic | One invalid charge leaves the rest of the batch confirmed | Either all selected charges are confirmed or none are |
| TP-024 | Charge lists and totals use snapshots and filters | Totals use current contract amounts or ignore filters | Aggregates match the filtered charge amounts |
| TP-025 | Cancelled period remains occupied | Cancellation allows a second charge for the same period | A later generation does not create another charge |

## Collection

| ID | Perspective | What could go wrong | What must remain true |
| --- | --- | --- | --- |
| TP-026 | Only confirmed outstanding charges can be submitted | Unconfirmed, cancelled, collected, or pending charges are submitted | Submission is rejected |
| TP-027 | Submission creates a pending collection request | Submission settles the charge immediately | Charge becomes collection pending |
| TP-028 | Success settles the obligation | Success leaves the amount outstanding or settles twice | Charge becomes collected and outstanding total decreases once |
| TP-029 | Failure records a reason and keeps the obligation | Failure clears the debt or loses the reason | Charge returns to outstanding with the reason visible |
| TP-030 | Failed charges can be retried | Retry is blocked after failure, or retry is allowed while pending | A new request is created only after failure |
| TP-031 | Duplicate result delivery has no second effect | Replaying a success increases collected totals again | Totals and states stay unchanged |
| TP-032 | Conflicting result is rejected | A failed request later becomes successful from a second result | Final request state stays unchanged |
| TP-033 | Unknown request result is rejected | A stray result changes another charge | No totals change |
| TP-034 | Outstanding and summary views match charge states | Collected, failed, and outstanding amounts disagree with records | Summary equals the underlying charges and requests |

## History, money, and quality

| ID | Perspective | What could go wrong | What must remain true |
| --- | --- | --- | --- |
| TP-035 | Significant transitions are recorded | Confirmation or collection leaves no investigation trail | History shows actor, time, and state change |
| TP-036 | Money remains integer minor units | A fractional or floating-point amount enters totals | Invalid amounts are rejected and totals stay integers |
| TP-037 | Invalid state transitions are rejected | A forbidden transition silently succeeds | State remains unchanged and the actor sees an error |
| TP-038 | Passwords are not stored in plaintext | A database read reveals staff passwords | Only salted hashes are stored |
| TP-039 | Result application failure does not partially settle a charge | Request is marked successful while the charge remains outstanding | The transaction leaves the previous state intact |
| TP-040 | Logs omit secrets | Sign-in logs contain passwords | Logs contain operation outcome without credentials |
| TP-041 | Period boundary eligibility is correct | A contract starting on the first or last day is mishandled | Eligibility matches BR-04 |
| TP-042 | Zero and negative amounts are rejected | A non-positive charge is confirmed or collected | The amount is refused before persistence |
| TP-043 | Session expiry or logout ends access | A signed-out browser continues to post actions | Later requests are unauthenticated |

## Notes on granularity

Perspectives describe risks and required truths. They are intentionally coarser than test cases. Stage 4 derives conditions and cases from the prioritized perspectives.

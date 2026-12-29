# Domain Model

This document records domain analysis performed after the Software Requirements Specification and before any database schema or API design.

Candidate nouns from the initial brief were treated as hypotheses. Each concept was kept only when it had identity, a lifecycle, or an invariant that the business needs to preserve.

## 1. Modeling goals

The model must make these distinctions explicit:

- A **payment obligation** is not the same thing as a **collection attempt**.
- **Current** customer or contract information is not the same thing as **historical** billing information.
- **Business state** is not the same thing as **technical processing state**.

## 2. Concepts retained

### 2.1 Customer

A Customer is a party that may hold contracts and receive charges.

| Aspect | Decision |
| --- | --- |
| Identity | System identifier plus a unique business reference |
| Lifecycle | `ACTIVE` → `INACTIVE` |
| Current data | Reference, name, email, status |
| Historical role | Charges copy the name and reference that applied when the charge was generated |

A customer is deactivated rather than deleted. Deactivation is refused while any contract is active, so billing responsibility cannot become ambiguous.

### 2.2 Contract

A Contract is an agreement that an active customer will be charged a recurring amount during an effective period.

| Aspect | Decision |
| --- | --- |
| Identity | System identifier |
| Owner | Exactly one customer |
| Lifecycle | `ACTIVE` → `TERMINATED` |
| Effective period | Start date and optional end date |
| Current commercial amount | The latest recorded recurring amount, with its effective date |

A customer may hold many contracts. Contracts are not deleted when terminated.

### 2.3 Recurring amount revision

A change to the recurring amount is a domain fact, not an in-place overwrite of history.

Each revision records:

- the contract
- the new amount
- the date from which the amount is effective
- the time the revision was recorded

The amount used to bill period `P` is the revision with the latest effective date on or before the first day of `P`. If no later revision exists, the original contract amount applies from the contract start date.

This concept exists because BR-05 and BR-10 require amount history without rewriting earlier charges.

### 2.4 Billing period

A Billing Period is a value object: a calendar month `YYYY-MM`.

It has no independent lifecycle. It identifies the service month being billed. Two charges for the same contract must not share a billing period.

### 2.5 Money

Money is a value object: a non-negative integer count of minor units in the single system currency.

Rules:

- Arithmetic stays in integers.
- A recurring amount or charge amount used for billing must be strictly positive.
- Display formatting is an interface concern. Domain comparisons use minor units.

### 2.6 Charge

A Charge is the billing record for one contract and one billing period.

| Aspect | Decision |
| --- | --- |
| Identity | System identifier |
| Business uniqueness | Contract + billing period |
| Snapshot | Customer reference, customer name, service name, billed amount, billing period |
| Billing state | `UNCONFIRMED`, `CONFIRMED`, `CANCELLED` |
| Collection state | Derived from confirmation and collection requests: not collectible, outstanding, collection pending, collected |

The snapshot is part of the charge. Later edits to the customer or contract do not update it automatically. An operator may edit the amount or description only while the charge is unconfirmed.

### 2.7 Payment obligation

A Payment Obligation is a domain concept, not a separate stored record.

It comes into existence when a charge is confirmed. Its amount is the confirmed charge amount. It remains outstanding until a collection request for that charge succeeds. Failure of a collection attempt does not close the obligation.

Storing a second obligation record would duplicate the confirmed charge and create a consistency problem: two records could disagree about the amount owed. The confirmed charge **is** the obligation record.

### 2.8 Collection request

A Collection Request is one attempt to collect one confirmed charge.

| Aspect | Decision |
| --- | --- |
| Identity | System identifier, also sent to the simulated processor as the request reference |
| Lifecycle | `PENDING` → `SUCCEEDED` or `FAILED` |
| Relationship | Many requests may exist for one charge over time; at most one may be `PENDING` |
| Result data | Processor result identifier, outcome, failure reason, processed time |

A retry after failure creates a new collection request. The failed request remains part of history.

### 2.9 Collection result

A Collection Result is the processor’s report about one collection request. It is not a separate accounting document.

The result is applied to the collection request and, when successful, settles the charge obligation. The processor result identifier is the idempotency key. A second delivery of the same identifier is acknowledged and ignored.

### 2.10 Billing run

A Billing Run is the record of one generation request for one billing period.

It exists so operators can review what a generation attempt did: who requested it, when, how many charges were created, and how many eligible contracts were skipped because a charge already existed. The run does not own charges; charges remain independently identifiable by contract and period.

### 2.11 State transition record

A State Transition Record captures a significant business change: entity type, entity identifier, previous state, new state, actor, time, and a short reason.

This supports investigation. It is an audit record of business state, not a substitute for the current state of the entity.

### 2.12 Internal user

An Internal User is a staff account with a role of `OPERATOR` or `MANAGER`. Users authenticate to the system. They are supporting actors in the billing domain, not customers.

## 3. Concepts considered and not modeled as entities

| Candidate | Decision | Reason |
| --- | --- | --- |
| Invoice | Not modeled | The charge is the billing record. Document delivery is out of scope |
| Payment | Not modeled as a cash receipt | Successful collection settles the obligation. There is no cash ledger |
| Account or ledger | Not modeled | General ledger functionality is out of scope |
| Payment method | Not modeled | Real payment credentials are out of scope |
| Tax line | Not modeled | Complex taxation is out of scope |
| Separate obligation table | Rejected | The confirmed charge already represents the amount owed |

## 4. Relationships and cardinality

| Relationship | Cardinality | Rule |
| --- | --- | --- |
| Customer to Contract | 1 to many | A contract belongs to one customer |
| Contract to Amount Revision | 1 to many | At least the initial amount exists as the contract’s starting amount; later changes append revisions |
| Contract to Charge | 1 to many | At most one charge per billing period |
| Charge to Collection Request | 1 to many | Zero until the charge is confirmed and submitted |
| Collection Request to Collection Result | 1 to 0..1 | A pending request has no final result |
| Billing Run to Charge | 1 to many, informational | A charge records the run that created it |
| User to State Transition | 1 to many | System-applied processor results use a processor actor label |

## 5. Invariants

| ID | Invariant |
| --- | --- |
| INV-01 | Customer references are unique |
| INV-02 | A contract belongs to exactly one customer |
| INV-03 | A contract end date is absent or on or after the start date |
| INV-04 | Recurring amounts and billed amounts are positive integer minor units |
| INV-05 | At most one charge exists for a contract and billing period |
| INV-06 | A charge snapshot does not change when customer or contract master data changes |
| INV-07 | Only an `UNCONFIRMED` charge may change amount or description, or become `CANCELLED` |
| INV-08 | Only an `UNCONFIRMED` charge may become `CONFIRMED` |
| INV-09 | A `CONFIRMED` charge keeps its confirmed amount and snapshots |
| INV-10 | A collection request may be created only for a confirmed, uncollected charge with no pending request |
| INV-11 | A charge is collected only when one of its collection requests has succeeded |
| INV-12 | A failed collection request leaves the charge outstanding |
| INV-13 | A processor result identifier is applied at most once |
| INV-14 | At most one collection request per charge is `PENDING` |
| INV-15 | An inactive customer has no active contract |
| INV-16 | A terminated contract does not become active again in this release |

## 6. State transitions

### 6.1 Customer

| From | To | Trigger | Rejected when |
| --- | --- | --- | --- |
| — | ACTIVE | Registration | Reference is missing or duplicated |
| ACTIVE | ACTIVE | Update details | Customer is inactive and the change is not allowed; inactive records remain readable |
| ACTIVE | INACTIVE | Deactivation | Any contract is still active |

Inactive customers may still be viewed. This release does not reactivate customers.

### 6.2 Contract

| From | To | Trigger | Rejected when |
| --- | --- | --- | --- |
| — | ACTIVE | Creation | Customer is inactive, amount is invalid, or dates are inconsistent |
| ACTIVE | ACTIVE | Amount revision | New amount is invalid or contract is terminated |
| ACTIVE | TERMINATED | Termination | Contract is already terminated or termination date precedes start date |

### 6.3 Charge billing state

| From | To | Trigger | Rejected when |
| --- | --- | --- | --- |
| — | UNCONFIRMED | Generation | Contract is ineligible or a charge already exists for the period |
| UNCONFIRMED | UNCONFIRMED | Modify amount or description | Charge is not unconfirmed or amount is invalid |
| UNCONFIRMED | CANCELLED | Cancellation | Charge is not unconfirmed |
| UNCONFIRMED | CONFIRMED | Manager confirmation | Charge is not unconfirmed or actor is not a manager |
| CONFIRMED | CANCELLED | Any cancel request | Always rejected |
| CONFIRMED | UNCONFIRMED | Any reopen request | Always rejected |

### 6.4 Collection request state

| From | To | Trigger | Rejected when |
| --- | --- | --- | --- |
| — | PENDING | Submission | Charge is not confirmed, already collected, or already has a pending request |
| PENDING | SUCCEEDED | Success result | Request is not pending, unless the same result identifier was already applied |
| PENDING | FAILED | Failure result | Request is not pending, unless the same result identifier was already applied |
| SUCCEEDED | FAILED | Conflicting result | Always rejected |
| FAILED | SUCCEEDED | Conflicting result | Always rejected |

### 6.5 Charge collection state

Collection state is derived:

| Billing state | Collection requests | Collection state |
| --- | --- | --- |
| UNCONFIRMED or CANCELLED | none | NOT_COLLECTIBLE |
| CONFIRMED | none, or latest final request failed and none pending | OUTSTANDING |
| CONFIRMED | one pending request | COLLECTION_PENDING |
| CONFIRMED | a succeeded request | COLLECTED |

## 7. Temporal rules

- Billing eligibility uses dates, not timestamps.
- The amount for period `P` is selected using the first calendar day of `P`.
- A contract that overlaps `P` by at least one day is billed the full applicable amount.
- Termination on a date inside `P` still allows billing for `P` if the contract overlapped `P` and was otherwise eligible at generation time. Future periods after the end date are not eligible.
- Confirmed history is immutable even when later revisions change current contract amounts.

## 8. Consistency boundaries

A consistency boundary is a set of changes that must succeed or fail together.

| Boundary | Must commit together | Why |
| --- | --- | --- |
| Customer deactivation | Status change and the check that no active contract exists | Prevents an inactive customer with an active contract |
| Contract creation | Contract row and initial amount fact | A contract must always have a billable amount history |
| Amount revision | Revision record and current amount pointer | Billing must not observe a current amount without its effective date |
| Charge generation for one contract | Charge insert, snapshot, and uniqueness check | Duplicate period charges must be impossible |
| Batch confirmation | Every selected charge moves to confirmed, or none do | A manager must not believe a partial batch succeeded |
| Collection submission | Pending request creation and the check that no other request is pending | Prevents overlapping attempts |
| Collection result application | Idempotency record, request final state, charge collection outcome, and transition history | Duplicate or partial application would corrupt totals |

Charge generation for a whole period may create many charges. Each contract-period charge is its own uniqueness boundary. A later contract in the same run may fail without deleting charges already created for other contracts. The billing run reports created and skipped counts. This is acceptable because generation is idempotent: rerunning the period fills only missing eligible charges.

## 9. Domain events

Domain events are useful as an explanation of facts that already happened. This system does not need an event bus.

Useful recorded facts:

- ChargeGenerated
- ChargeConfirmed
- ChargeCancelled
- ChargeModified
- CollectionRequested
- CollectionSucceeded
- CollectionFailed
- CustomerDeactivated
- ContractTerminated
- ContractAmountChanged

These facts are persisted as state transition records. They are not published to external subscribers.

## 10. Business state versus technical processing state

| Business state | Technical processing state |
| --- | --- |
| Charge is unconfirmed, confirmed, or cancelled | Database transaction committed or rolled back |
| Collection request is pending, succeeded, or failed | HTTP call to the simulator succeeded or timed out |
| Obligation is outstanding or collected | Log line written |

A timeout while contacting the simulator does not by itself mark collection failed. The request remains pending until a result is applied or an operator records a simulated result through the supported processor workflow. The simulator design keeps this workflow deterministic for the case study; see the architecture decision on processor simulation.

## 11. Current data versus historical data

| Current data | Historical billing data |
| --- | --- |
| Customer name and email | Name and reference snapshotted on the charge |
| Contract current amount | Amount snapshotted on the charge |
| Contract status | Charge billing and collection states |

Screens that show “what we bill now” read current customer and contract data. Screens that show “what we billed” read charge snapshots.

## 12. Why this model is sufficient

The model supports every in-scope use case with a small set of concepts. It keeps the obligation on the confirmed charge, isolates collection attempts, and preserves history through snapshots and amount revisions. It avoids ledger accounts, invoice aggregates, and payment instruments that the scope excludes.

The conceptual diagram is in [docs/diagrams/domain-model.md](../diagrams/domain-model.md). Lifecycles and state transitions are in [docs/diagrams/lifecycles.md](../diagrams/lifecycles.md) and [docs/diagrams/state-transitions.md](../diagrams/state-transitions.md).

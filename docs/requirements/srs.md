# Software Requirements Specification

**System:** Billing and Collection Management System  
**Document status:** Baseline for implementation, subject to revision when analysis or implementation reveals a gap  
**Language of record:** English

This specification is self-contained. It describes the business problem and the required system behavior. It does not prescribe a framework, database schema, or API style.

## 1. Problem statement

Organizations that sell recurring services must turn active customer agreements into periodic charges, review those charges before they become payable, submit confirmed charges for collection, and track whether collection succeeded.

When this work is handled inconsistently, the organization can:

- miss a billing period for an eligible contract
- create more than one charge for the same contract and period
- confirm an incorrect amount
- lose the history of what was billed after customer or contract data later changes
- treat a failed collection as if the customer no longer owed the amount
- apply the same collection result twice

The system supports business operators and managers who need these activities to be repeatable, reviewable, and historically accurate. Payment collection is performed by a simulated external processor. No real money moves.

## 2. Business context

Typical users of this kind of system include educational institutions, fitness clubs, and subscription service providers. The system is organization-scoped: one deploying organization manages its own customers, contracts, charges, and collection results.

The initial release covers a single currency and a calendar-month billing cycle. Those choices are assumptions recorded in [Section 12](#12-assumptions-and-constraints), not hidden implementation details.

## 3. Business objectives

| ID | Objective | Success indication |
| --- | --- | --- |
| BO-01 | Reduce missed billing | An eligible contract without a charge for a selected period is visible before confirmation |
| BO-02 | Reduce duplicate billing | The system rejects a second charge for the same contract and billing period |
| BO-03 | Ensure billing amounts are reviewed before they become payable | A generated charge cannot be submitted for collection until it is confirmed |
| BO-04 | Track collection status of individual charges | Each confirmed charge shows whether it is uncollected, in collection, collected, or failed |
| BO-05 | Identify unsuccessful collections | Failed collection attempts remain visible with a recorded reason |
| BO-06 | Preserve historical billing information | Later customer or contract edits do not rewrite confirmed charge snapshots |
| BO-07 | Provide visibility into expected and collected revenue | Operators and managers can see confirmed, collected, and outstanding amounts for a period |

## 4. Stakeholders and actors

| ID | Actor | Interest |
| --- | --- | --- |
| ACT-01 | Business operator | Maintains customers and contracts, generates and prepares charges, submits collections, investigates failures |
| ACT-02 | Manager | Reviews billing quality, confirms charges, monitors collection outcomes and outstanding amounts |
| ACT-03 | Simulated payment processor | Accepts collection requests and returns success or failure results |
| ACT-04 | Organization owner | Needs reliable revenue visibility and an auditable billing history |
| ACT-05 | Customer | Affected by charges and collection outcomes; not a direct user of this system |

### 4.1 Role refinement

The initial brief distinguished operators and managers and allowed that distinction to be refined.

**Derived decision DR-ROLE-01:** The system has two internal roles.

- An **operator** may register and maintain customers and contracts, generate charges, modify or cancel unconfirmed charges, submit confirmed charges for collection, process simulated results, and view history.
- A **manager** may perform every operator action and, in addition, confirm charges individually or in a batch.

Confirmation is the control point that turns a reviewed charge into a payment obligation. Restricting confirmation to managers implements BO-03 without inventing a larger permission model.

Customers do not sign in. The simulated processor is not an interactive user; it is an external system boundary.

## 5. System context

The Billing and Collection Management System is the system of record for customers, contracts, charges, collection requests, and collection results.

It sends collection requests to the simulated payment processor and accepts collection results from that processor. It does not store real bank account numbers, card numbers, or payment credentials.

```text
Operator / Manager
        |
        v
Billing and Collection Management System
        |
        v
Simulated Payment Processor
```

A fuller context diagram is maintained in [docs/diagrams/system-context.md](../diagrams/system-context.md).

## 6. Scope and exclusions

### 6.1 In scope

- Customer registration, search, detail view, update, and deactivation
- Contract creation, amount changes, effective periods, and termination
- Periodic charge generation for a selected billing period
- Review, modification, and cancellation of unconfirmed charges
- Individual and batch confirmation of charges
- Browsing current and historical charges, including totals
- Submission of confirmed charges to a simulated processor
- Recording of collection success, failure, and failure reason
- Retry of collection after failure
- Outstanding amount display and collection summaries
- History of significant business state transitions
- Authentication and role checks for internal users

### 6.2 Out of scope

The following remain outside the initial scope:

- Actual financial transactions
- Real bank account or card information
- Production payment gateway integration
- Regulatory compliance certification
- Full accounting and general ledger posting
- Multi-currency support
- Complex taxation, discounts, and proration
- Partial payments and overpayments
- Credit notes and post-confirmation charge reversal
- Customer self-service
- Automatic scheduled billing without an operator or manager initiating generation
- Enterprise-scale multi-node infrastructure
- Email or postal invoice delivery

Additional features are accepted only when they directly support the business objectives or a stated non-functional requirement.

## 7. Domain glossary

| Term | Meaning |
| --- | --- |
| Customer | A party that receives recurring services from the organization |
| Contract | An agreement that a customer will be charged a recurring amount while the contract is effective |
| Billing period | A calendar month identified as `YYYY-MM` |
| Billing run | An operator- or manager-initiated generation of charges for one billing period |
| Charge | A billing record for one contract and one billing period |
| Unconfirmed charge | A generated charge that may still be modified or cancelled |
| Confirmed charge | A charge that has been reviewed and accepted as payable |
| Payment obligation | The amount a customer owes because a charge was confirmed. A failed collection does not remove it |
| Collection request | One attempt to collect a confirmed charge through the simulated processor |
| Collection result | The processor outcome for one collection request: success or failure |
| Outstanding amount | The confirmed amount that has not been successfully collected |
| Snapshot | Customer and contract values copied onto a charge at generation or confirmation time so later master-data edits do not rewrite history |
| Deactivation | Marking a customer inactive while retaining historical records |
| Termination | Ending a contract so that future periods are not billed |
| Simulated payment processor | A stand-in external system that returns deterministic collection results without moving money |

## 8. Business processes

### 8.1 Customer onboarding

1. An operator registers a customer with identifying and contact information.
2. The operator searches for the customer later and opens the customer record.
3. The operator updates contact information when it changes.
4. When the customer should no longer receive new service, the operator deactivates the customer after active contracts have been terminated.

### 8.2 Contract administration

1. An operator associates a contract with an active customer.
2. The contract records a service name, recurring amount, start date, and optional end date.
3. If the commercial amount changes, the operator records a new recurring amount and the date from which it applies.
4. When service ends, the operator terminates the contract. Historical charges remain.

### 8.3 Periodic billing

1. A manager or operator selects a billing period and requests charge generation.
2. The system creates unconfirmed charges for eligible contracts that do not already have a charge for that period.
3. The operator reviews generated charges, including contracts that were expected but produced no charge.
4. The operator may correct or cancel an unconfirmed charge.
5. A manager confirms individual charges or a batch of unconfirmed charges.
6. Confirmed charges become payment obligations and can no longer be edited in place.

### 8.4 Collection

1. An operator submits one or more confirmed, uncollected charges to the simulated processor.
2. The system records a collection request for each submission.
3. The processor later returns a success or failure result.
4. A successful result marks the obligation collected.
5. A failed result records the reason and leaves the obligation outstanding.
6. The operator may submit a new collection request after a failure.
7. If the same result is delivered more than once, the second delivery does not change accounting totals.

### 8.5 Investigation

1. An operator or manager opens a charge, customer, or period summary.
2. The system shows the charge snapshot, confirmation state, collection requests, results, and recorded state transitions.
3. Historical confirmed amounts remain visible even if the customer name or contract amount later changed.

## 9. Use cases

| ID | Use case | Primary actor | Goal |
| --- | --- | --- | --- |
| UC-01 | Sign in | Operator, Manager | Access the system under an assigned role |
| UC-02 | Register customer | Operator | Create a customer record |
| UC-03 | Search and list customers | Operator, Manager | Find customers by name, reference, or status |
| UC-04 | View customer details | Operator, Manager | Inspect a customer, contracts, and billing history |
| UC-05 | Update customer | Operator | Correct current customer information |
| UC-06 | Deactivate customer | Operator | Stop new activity while preserving history |
| UC-07 | Create contract | Operator | Associate a recurring charge agreement with a customer |
| UC-08 | Change recurring amount | Operator | Record a future recurring amount without rewriting history |
| UC-09 | Terminate contract | Operator | End future billing for a contract |
| UC-10 | Generate periodic charges | Operator, Manager | Create unconfirmed charges for eligible contracts in a period |
| UC-11 | Review generated charges | Operator, Manager | Inspect a billing run, including missing expected charges |
| UC-12 | Modify unconfirmed charge | Operator | Correct amount or description before confirmation |
| UC-13 | Cancel unconfirmed charge | Operator | Withdraw a charge that should not be billed |
| UC-14 | Confirm charges | Manager | Accept one charge or a batch as payable |
| UC-15 | Browse charges | Operator, Manager | Find current and historical charges and see totals |
| UC-16 | Submit charges for collection | Operator | Send confirmed charges to the simulated processor |
| UC-17 | Process collection result | Simulated processor, Operator | Record success or failure idempotently |
| UC-18 | Retry failed collection | Operator | Submit a new collection request for an outstanding charge |
| UC-19 | View outstanding amounts | Operator, Manager | See unpaid confirmed obligations |
| UC-20 | Summarize collection results | Manager | See collected, failed, and outstanding totals |
| UC-21 | Investigate history | Operator, Manager | Review state transitions for a billing or collection record |

Use case relationships are diagrammed in [docs/diagrams/use-cases.md](../diagrams/use-cases.md).

### 9.1 Selected use case specifications

#### UC-10 Generate periodic charges

**Preconditions:** The actor is signed in. A billing period is selected.

**Main flow:**

1. The actor requests generation for the period.
2. The system selects contracts eligible for that period.
3. For each eligible contract with no existing charge for the period, the system creates an unconfirmed charge using the recurring amount applicable to that period.
4. The system snapshots customer name, customer reference, contract service name, and billed amount onto the charge.
5. The system reports how many charges were created and how many eligible contracts were skipped because a charge already existed.

**Exceptional flows:**

- If generation is requested again for the same period, existing charges are left unchanged and duplicates are not created.
- If a contract is not eligible, no charge is created.
- If two generation requests run concurrently, at most one charge exists for each contract and period.

#### UC-14 Confirm charges

**Preconditions:** The actor is a manager. Each selected charge is unconfirmed.

**Main flow:**

1. The manager reviews amounts.
2. The manager confirms one charge or a selected batch.
3. The system marks each accepted charge confirmed and records the confirming actor and time.
4. Each confirmed charge becomes an outstanding payment obligation.

**Exceptional flows:**

- An operator who is not a manager is refused.
- A cancelled or already confirmed charge is rejected.
- If any charge in a batch is not confirmable, the system reports the failure. Batch confirmation is atomic: either every selected charge is confirmed, or none are. This avoids a partially confirmed batch that the manager believes succeeded.

#### UC-17 Process collection result

**Preconditions:** A collection request exists.

**Main flow:**

1. A result arrives with a collection request identifier, an outcome, and a processor result identifier.
2. The system records the result.
3. Success marks the charge collected.
4. Failure records the reason and returns the charge to an outstanding, retryable state.

**Exceptional flows:**

- A repeated delivery of the same processor result identifier is accepted as a duplicate and does not change totals.
- A result for an unknown collection request is rejected and recorded as unprocessable.
- A success result for a charge that is already collected does not create a second collection credit.
- A result that conflicts with an already recorded final result for the same request is rejected.

## 10. Functional requirements

Requirement identifiers are stable. “Derived” means the requirement was inferred during analysis rather than copied from the initial brief.

### 10.1 Access

| ID | Requirement | Source |
| --- | --- | --- |
| FR-ACC-01 | The system shall require an internal user to sign in before using business functions | Derived from security needs and actors |
| FR-ACC-02 | The system shall distinguish operator and manager roles | DR-ROLE-01 |
| FR-ACC-03 | The system shall refuse charge confirmation by a user who is not a manager | DR-ROLE-01, BO-03 |

### 10.2 Customer management

| ID | Requirement | Source |
| --- | --- | --- |
| FR-CUS-01 | The system shall allow an operator to register a customer with a unique customer reference, name, and contact email | Explicit |
| FR-CUS-02 | The system shall allow operators and managers to search and list customers by reference, name, and status | Explicit |
| FR-CUS-03 | The system shall display customer details, including current contracts and related charges | Explicit |
| FR-CUS-04 | The system shall allow an operator to update current customer information | Explicit |
| FR-CUS-05 | The system shall allow an operator to deactivate a customer | Explicit |
| FR-CUS-06 | The system shall preserve charges and contracts after customer deactivation | Explicit |
| FR-CUS-07 | The system shall reject deactivation while the customer still has an active contract | Derived: deactivation must not silently stop or continue billing |

### 10.3 Contract management

| ID | Requirement | Source |
| --- | --- | --- |
| FR-CON-01 | The system shall allow an operator to create a contract for an active customer | Explicit |
| FR-CON-02 | The system shall record a service name, recurring amount, start date, and optional end date on each contract | Explicit |
| FR-CON-03 | The system shall allow an operator to change the recurring amount by recording the new amount and the date it becomes effective | Explicit, refined |
| FR-CON-04 | The system shall allow an operator to terminate a contract on a stated date | Explicit |
| FR-CON-05 | The system shall reject contract creation for a deactivated customer | Derived |
| FR-CON-06 | The system shall retain terminated contracts and their charges | Explicit historical preservation |

### 10.4 Billing management

| ID | Requirement | Source |
| --- | --- | --- |
| FR-BIL-01 | The system shall generate unconfirmed charges for eligible contracts in a selected billing period | Explicit |
| FR-BIL-02 | The system shall prevent more than one charge for the same contract and billing period | Explicit business rule |
| FR-BIL-03 | The system shall allow operators and managers to review charges generated for a period | Explicit |
| FR-BIL-04 | The system shall show eligible contracts that have no charge for the selected period | Derived from BO-01 |
| FR-BIL-05 | The system shall allow an operator to modify the amount or description of an unconfirmed charge | Explicit |
| FR-BIL-06 | The system shall allow an operator to cancel an unconfirmed charge | Explicit |
| FR-BIL-07 | The system shall allow a manager to confirm a single unconfirmed charge | Explicit |
| FR-BIL-08 | The system shall allow a manager to confirm a selected batch of unconfirmed charges atomically | Explicit, refined |
| FR-BIL-09 | The system shall allow operators and managers to browse charges by period, customer, contract, and status | Explicit |
| FR-BIL-10 | The system shall display charge details, including snapshots and collection state | Explicit |
| FR-BIL-11 | The system shall display aggregated charge amounts for a filtered set of charges | Explicit |
| FR-BIL-12 | The system shall snapshot billing identity and amount onto the charge so later master-data changes do not alter that charge | Explicit business rule |
| FR-BIL-13 | The system shall refuse in-place modification of a confirmed charge | Explicit business rule |

### 10.5 Collection management

| ID | Requirement | Source |
| --- | --- | --- |
| FR-COL-01 | The system shall allow an operator to submit a confirmed charge to the simulated payment processor | Explicit |
| FR-COL-02 | The system shall record a distinct collection request for each submission | Derived from obligation versus attempt |
| FR-COL-03 | The system shall accept a collection result and record success or failure | Explicit |
| FR-COL-04 | The system shall record a failure reason when collection fails | Explicit |
| FR-COL-05 | The system shall keep a failed charge outstanding | Explicit business rule |
| FR-COL-06 | The system shall allow a new collection request after a failed request, and shall refuse a new request while another request for the same charge is still awaiting a result | Derived |
| FR-COL-07 | The system shall ignore a repeated delivery of an already processed collection result without changing collected or outstanding totals | Explicit business rule |
| FR-COL-08 | The system shall display outstanding amounts | Explicit |
| FR-COL-09 | The system shall summarize collection results for a period, including collected, failed, and outstanding counts and amounts | Explicit |
| FR-COL-10 | The system shall refuse collection submission for a charge that is not confirmed, is cancelled, is already collected, or already has an open collection request | Derived |

### 10.6 History and traceability

| ID | Requirement | Source |
| --- | --- | --- |
| FR-HIS-01 | The system shall preserve historical charges and collection results | Explicit |
| FR-HIS-02 | The system shall record significant business state transitions with actor, time, and resulting state | Explicit |
| FR-HIS-03 | The system shall allow an operator or manager to inspect the transition history of a charge | Explicit |

## 11. Business rules

| ID | Rule | Notes from analysis |
| --- | --- | --- |
| BR-01 | A contract may have at most one charge for a given billing period | Cancellation does not free the period for a second charge. Regeneration of a cancelled charge is out of scope; the period remains occupied so that history stays unambiguous |
| BR-02 | Monetary amounts are stored and calculated as integer minor units | No binary floating-point arithmetic is used for money |
| BR-03 | A charge may be generated only for an eligible contract and billing period | Eligibility is defined in BR-04 |
| BR-04 | A contract is eligible for billing period `P` when all of the following hold: the contract is not terminated before `P` starts; the contract start date is on or before the last day of `P`; the contract end date, if present, is on or after the first day of `P`; the customer is active; and no charge already exists for that contract and period | A contract that starts or ends mid-month is billed the full applicable recurring amount. Proration is out of scope |
| BR-05 | The amount billed for a period is the recurring amount effective on the first day of that period | An amount change effective after the first day applies from the next billing period |
| BR-06 | An unconfirmed charge may be modified or cancelled | Modification cannot change the contract or billing period |
| BR-07 | A confirmed charge must not be directly overwritten | Amount, customer snapshot, contract snapshot, and period are immutable after confirmation |
| BR-08 | Only a confirmed charge may be submitted for collection | Unconfirmed and cancelled charges are rejected |
| BR-09 | Repeated delivery of the same collection result must not create a second accounting effect | Idempotency is keyed by processor result identifier |
| BR-10 | Changes to current customer or contract information must not alter a confirmed charge snapshot | Unconfirmed charges also keep the snapshot taken at generation; operators who need a different amount edit the charge explicitly |
| BR-11 | A failed collection does not eliminate the payment obligation | The charge remains outstanding and may be submitted again |
| BR-12 | Invalid business state transitions must be rejected | Allowed transitions are listed in the domain model |
| BR-13 | A customer reference must be unique | Prevents ambiguous customer identity |
| BR-14 | A recurring amount must be a positive integer number of minor units | Zero and negative charges are rejected |
| BR-15 | A contract end date must not precede its start date | Period integrity |
| BR-16 | Only one collection request for a charge may be awaiting a result at a time | Prevents overlapping collection attempts |
| BR-17 | A charge that has been successfully collected must not be submitted again | The obligation is settled |
| BR-18 | Batch confirmation succeeds only if every selected charge can be confirmed | Partial confirmation of a submitted batch is not applied |
| BR-19 | Deactivation is refused while any contract for the customer is active | See FR-CUS-07 |
| BR-20 | Termination stops future eligibility and does not cancel already generated charges | Existing unconfirmed charges remain reviewable; confirmed charges remain payable |

### 11.1 Edge cases investigated

| Scenario | Resolution |
| --- | --- |
| Generation run twice for the same period | Second run creates no duplicate charges |
| Contract amount changes after a charge is generated | Existing charge keeps its amount unless an operator edits it while unconfirmed |
| Contract amount changes on the 15th | Current period keeps the amount effective on the first day; next period uses the new amount |
| Customer renamed after confirmation | Confirmed charge still shows the snapshotted name |
| Collection fails, then succeeds on retry | First request remains failed; second request settles the obligation |
| Same success result delivered twice | Collected total increases once |
| Confirm and cancel the same unconfirmed charge concurrently | One operation succeeds; the other is rejected by state or version check |
| Deactivate customer with an active contract | Rejected |
| Terminate contract after a charge for the current period was generated | Existing charge remains; later periods are not generated |
| Charge cancelled while unconfirmed | Period remains occupied; charge stays visible as cancelled |
| Processor returns a result for an unknown request | Rejected; no charge totals change |
| Two operators generate the same period at the same time | Uniqueness constraint allows only one charge per contract and period |

### 11.2 Rules deliberately not introduced

The following were considered and excluded because they add accounting complexity without serving the stated objectives:

- Proration for partial months
- Tax calculation
- Late fees
- Partial settlement
- Automatic write-off
- General-ledger debit and credit posting
- Reopening a confirmed charge

## 12. Assumptions and constraints

### 12.1 Assumptions

| ID | Assumption | Rationale |
| --- | --- | --- |
| ASM-01 | The deploying organization uses one currency, recorded as `JPY`, with minor unit equal to one yen | Multi-currency is out of scope. Integer yen avoids a second display conversion while still forbidding floating-point money |
| ASM-02 | Billing periods are calendar months | The brief asks for periodic charges and does not require anniversary billing |
| ASM-03 | Charge generation is initiated by an operator or manager for a selected period | Review before confirmation is a stated objective. Unattended scheduling is not required for the initial release |
| ASM-04 | A customer may hold multiple contracts | Common for institutions and clubs that sell more than one service |
| ASM-05 | The simulated processor may complete asynchronously after submission | Collection results are a separate business event from submission |
| ASM-06 | Internal users are provisioned by the deployment, not by public self-registration | The system serves organization staff |
| ASM-07 | Expected data volume is a single organization with up to about 10,000 customers and 100,000 charges | This bounds performance requirements without inventing enterprise scale |
| ASM-08 | The simulated processor is trusted to identify its own results, but deliveries may be duplicated or delayed | Matches the stated idempotency rule |

### 12.2 Constraints

| ID | Constraint |
| --- | --- |
| CON-01 | No real payment network or bank integration may be used |
| CON-02 | Historical confirmed charges must remain reconstructable after later master-data edits |
| CON-03 | The development environment must be reproducible from a fresh checkout using documented commands |
| CON-04 | The system must be usable through a web interface by operators and managers |

### 12.3 Open questions

| ID | Question | Current handling |
| --- | --- | --- |
| OQ-01 | Should a cancelled charge release the billing period for regeneration? | Closed by BR-01: the period remains occupied. Revisit if operators must rebill after cancellation |
| OQ-02 | Should managers be able to confirm their own generated charges? | Allowed. Separation of duties is not required by the initial brief |
| OQ-03 | Should amount changes support a scheduled future date beyond “next period”? | Supported by an effective date, applied according to BR-05 |
| OQ-04 | Is invoice document generation required? | Out of scope. Charge detail is the billing record |

## 13. Non-functional requirements

Each requirement is written so that it can be verified by inspection, automated test, or a documented operational check.

| ID | Quality | Requirement | Verification |
| --- | --- | --- | --- |
| NFR-DI-01 | Data integrity | Every persisted monetary value used in totals is an integer minor-unit amount | Schema and unit tests reject non-integer money |
| NFR-DI-02 | Data integrity | The database enforces uniqueness of customer reference and of `(contract, billing period)` | Integration test attempts a duplicate insert |
| NFR-CC-01 | Concurrency | Concurrent generation for the same period produces at most one charge per contract and period | Concurrency integration test |
| NFR-CC-02 | Concurrency | Concurrent confirmation and cancellation of the same unconfirmed charge results in exactly one successful transition | Concurrency integration test |
| NFR-ID-01 | Idempotency | Reprocessing a collection result with the same processor result identifier leaves collected and outstanding totals unchanged | Integration test delivers the same result twice |
| NFR-SE-01 | Security | Business pages and actions reject unauthenticated access | System test |
| NFR-SE-02 | Security | Confirmation is rejected for an authenticated operator who is not a manager | System test |
| NFR-SE-03 | Security | Passwords are stored only as salted hashes | Code and persistence inspection |
| NFR-SE-04 | Security | The system does not store bank account or card data | Scope inspection |
| NFR-AU-01 | Auditability | Confirmation, cancellation, collection submission, and collection result recording append a state-transition record | Integration test |
| NFR-RE-01 | Reliability | A failed collection result recording transaction leaves the previous charge and request state unchanged | Fault-oriented integration test |
| NFR-RC-01 | Recoverability | The documented backup procedure is a copy of the application database file while the application is stopped, or an equivalent consistent snapshot | Development documentation inspection |
| NFR-PE-01 | Performance | Under ASM-07, customer search, charge list for one period, and period summary return within 2 seconds on the documented development machine | Measured check with seeded data; the target is tied to interactive operator use, not a public SLA |
| NFR-MA-01 | Maintainability | Domain rules for eligibility, money, and state transitions are implemented in modules that can be tested without the web framework | Unit tests import those modules directly |
| NFR-TE-01 | Testability | Collection outcomes can be produced deterministically in tests without network access | Test suite inspection |
| NFR-OB-01 | Observability | Application logs include request outcome, actor identifier when known, and business operation name, and do not include passwords | Log inspection during tests or local run |
| NFR-DV-01 | Reproducibility | A fresh checkout can install, initialize, test, and run the application using only the documented commands and the declared environment tool | Follow `docs/development/environment.md` |

## 14. Acceptance criteria

| ID | Criterion | Traces to |
| --- | --- | --- |
| AC-01 | An operator can register, find, update, and deactivate a customer, and historical charges remain visible after deactivation | FR-CUS-01 to FR-CUS-06 |
| AC-02 | Deactivation fails while an active contract exists | FR-CUS-07, BR-19 |
| AC-03 | An operator can create, reprice, and terminate a contract, and a deactivated customer cannot receive a new contract | FR-CON-01 to FR-CON-06 |
| AC-04 | Generating a period creates one unconfirmed charge per eligible contract and reports already billed contracts without duplicating them | FR-BIL-01, FR-BIL-02, BR-01, BR-04 |
| AC-05 | An operator can modify or cancel an unconfirmed charge and cannot modify a confirmed charge | FR-BIL-05, FR-BIL-06, FR-BIL-13 |
| AC-06 | A manager can confirm one charge or a valid batch; an operator cannot confirm; an invalid batch confirms nothing | FR-BIL-07, FR-BIL-08, FR-ACC-03, BR-18 |
| AC-07 | Charge lists show snapshots, statuses, and aggregated amounts | FR-BIL-09 to FR-BIL-12 |
| AC-08 | A confirmed charge can be submitted; an unconfirmed, cancelled, collected, or already submitted charge cannot | FR-COL-01, FR-COL-10 |
| AC-09 | A success result settles the charge; a failure result records a reason and leaves the amount outstanding | FR-COL-03 to FR-COL-05, BR-11 |
| AC-10 | A duplicate result delivery does not change totals; a failed charge can be submitted again | FR-COL-06, FR-COL-07, BR-09 |
| AC-11 | Outstanding and collection summary views show confirmed, collected, failed, and outstanding amounts for a period | FR-COL-08, FR-COL-09, BO-07 |
| AC-12 | Renaming a customer does not change the name stored on an existing confirmed charge | FR-BIL-12, BR-10 |
| AC-13 | Charge history shows generation, confirmation, submission, and result transitions | FR-HIS-02, FR-HIS-03 |
| AC-14 | Unauthenticated users cannot open business pages | NFR-SE-01 |
| AC-15 | The documented environment commands build and test the project from a fresh checkout | NFR-DV-01 |

## 15. Requirements classification summary

| Class | Where recorded |
| --- | --- |
| Explicit requirements | Functional requirements marked Explicit |
| Derived requirements | Functional requirements marked Derived, plus DR-ROLE-01 |
| Assumptions | ASM-01 to ASM-08 |
| Constraints | CON-01 to CON-04 |
| Open questions | OQ-01 to OQ-04 |
| Engineering decisions | Architecture Decision Records, after domain analysis |

Implementation choices such as framework, schema, and transport are intentionally absent from this specification.

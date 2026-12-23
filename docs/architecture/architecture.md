# System Architecture

This architecture was designed together with the test plan. The relationships between design choices and verification concerns are recorded in [architecture and test relationships](test-relationships.md).

## 1. System boundary

The system boundary contains the Next.js application, the SQLite database file, and the in-process payment processor simulator.

Outside the boundary:

- Operators and managers using a browser
- The developer or operator who starts the process and holds the database file

The simulator is inside the deployable process and outside the billing domain. Application services depend on a processor port. Tests replace that port with a deterministic fake.

## 2. Component responsibilities

| Component | Responsibility | Must not do |
| --- | --- | --- |
| Web UI | Present workflows, collect input, show validation and state | Enforce uniqueness or authorization as the only control |
| HTTP and page adapters | Authenticate, parse input, call application services, map errors to responses | Contain billing rules |
| Application services | Execute use cases and open transactions | Render HTML or know SQLite SQL details beyond repository calls |
| Domain modules | Money, eligibility, state transitions, collection rules | Read the database or the clock directly without injected time or loaded state |
| Repositories | Persist and load domain records | Decide business eligibility |
| Processor adapter | Submit collection requests and deliver simulated results | Change charge totals except through the result application service |
| Session and password module | Sign in staff and verify roles | Store plaintext passwords |

## 3. Module boundaries

```text
src/domain          pure rules and types
src/application     use cases and transaction orchestration
src/infrastructure  SQLite, sessions, password hashing, simulator, clock
src/app             Next.js routes and UI
```

Dependency direction points inward: UI and infrastructure depend on application and domain. Domain depends on nothing in the framework.

## 4. Communication

Browser interactions use ordinary HTTP form posts and server-rendered pages. This keeps consequential operations explicit and avoids a second client-side state model.

The processor interaction is an in-process function call that follows the documented contract. Result application is a separate application operation so duplicate delivery can be tested independently of submission.

## 5. Persistence strategy

SQLite stores:

- users
- customers
- contracts
- contract amount revisions
- billing runs
- charges
- collection requests
- processed processor result identifiers
- state transition records

Foreign keys are enabled. Money columns are integers. Charge uniqueness is a unique index on contract and billing period.

Charge collection state is stored as a derived value updated in the same transaction as collection request changes, and it can be recomputed from billing state and collection requests. The stored value exists for query efficiency. Tests verify that it matches the derivation rules.

## 6. Transaction management

Each consistency boundary in the domain model runs in one SQLite transaction:

- deactivate customer
- create contract with initial amount revision
- revise contract amount
- generate one charge
- modify or cancel one unconfirmed charge
- confirm a batch of charges
- submit one collection request
- apply one collection result

A period generation run processes contracts one at a time. Each charge insert is its own transaction so that one duplicate does not undo charges already created for other contracts. The run record stores counts after generation finishes.

## 7. Concurrency control

SQLite serializes writers. Unique constraints remain the final defense against duplicate charges and duplicate result identifiers.

Charges and collection requests carry a version number. Updates include the version that was read. If another operation already changed the row, the update affects zero rows and the use case fails with a conflict error.

Batch confirmation locks the selected charges by updating them inside one transaction. If any charge is no longer unconfirmed, the transaction rolls back.

## 8. Error handling

Application services return typed failures:

- validation failure
- unauthenticated
- forbidden
- not found
- conflict, including invalid state transition and stale version
- duplicate result, treated as a successful no-op for the processor caller

The UI shows the failure message and leaves previously committed data unchanged. Unexpected errors are logged and shown as a generic failure.

## 9. Authentication and authorization

Unauthenticated requests to business routes redirect to sign-in. Server actions and route handlers re-check the session. Confirmation checks the manager role inside the application service, not only in the page.

Passwords are hashed with scrypt. Session cookies are HTTP-only and signed.

## 10. External integration

The simulator accepts a collection request and later produces a result. The default demonstration behavior leaves the request pending until a result is delivered from the simulator console or from a test fake. This makes pending state visible and keeps result handling on one code path.

## 11. Background processing

No background worker is required. Generation, confirmation, and result application are initiated by a user or by a test. The simulator does not need a queue because result delivery is an explicit operation in this case study.

## 12. Logging and observability

Each application operation logs:

- operation name
- outcome
- actor identifier when a user is signed in
- business identifiers such as charge or collection request id

Logs do not include passwords or session secrets. State transition records provide the business audit trail. Logs provide operational diagnosis.

## 13. Time

Eligibility and amount selection depend on calendar dates. Application services receive the current date from a clock dependency. Tests inject a fixed date so billing-period behavior is deterministic.

## 14. Deployment and configuration

The initial topology is one Node.js process and one SQLite file.

Configuration:

| Variable | Purpose |
| --- | --- |
| `DATABASE_PATH` | SQLite file location |
| `SESSION_SECRET` | Signing key for session cookies |
| `PORT` | HTTP port |

Local development may use documented defaults. The database is initialized by a migration and seed command.

## 15. What was deliberately omitted

- Microservices
- Message queues
- A separate API application
- Server-side rendering caches for billing totals
- Multi-node session storage

These would add failure modes without supporting a stated requirement.

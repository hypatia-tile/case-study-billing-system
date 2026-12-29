# ADR-002: Persistence and Transactions

- Status: Accepted
- Date: 2026-12-23

## Problem

Charge uniqueness, batch confirmation, and idempotent collection results require atomic writes and enforceable constraints. The persistence choice must support those invariants without introducing an unnecessary database server.

## Constraints

- ASM-07 volume: one organization, on the order of 10,000 customers and 100,000 charges
- Single application process for the initial deployment
- Duplicate charges and duplicate collection effects must be impossible even under concurrent requests
- Tests must run without a separately installed database service
- Recoverability can be a documented file snapshot for this scope

## Alternatives considered

| Alternative | Summary |
| --- | --- |
| A. SQLite file database | Embedded relational database with transactions and unique constraints |
| B. PostgreSQL server | Client-server relational database with stronger concurrent write throughput |
| C. In-memory or JSON file storage | Simple to start, weak constraints and concurrency |

## Evaluation

PostgreSQL would be appropriate if multiple application nodes or high concurrent write volume were required. Neither is in scope. JSON storage cannot enforce the uniqueness and transaction rules that BR-01 and BR-09 depend on.

SQLite provides serializable transactions, unique constraints, and foreign keys in a local file. Write serialization is acceptable for the assumed operator workload. Tests can use a temporary database file or an isolated connection.

Explicit SQL is preferred over a heavy ORM so that uniqueness constraints, integer money columns, and transaction boundaries remain visible in the case study.

## Decision

Use SQLite with WAL mode, foreign keys enabled, and explicit SQL. Application services open a transaction for each consistency boundary identified in the domain model.

Optimistic concurrency uses a row version on charges and collection requests. A stale update is rejected and the operator is asked to reload.

## Consequences

- The schema is a persistence mapping of the domain model, not the domain model itself.
- Unique indexes enforce customer reference and `(contract_id, billing_period)`.
- Collection result identifiers are unique.
- Horizontal scaling of writers is not supported. That limitation matches the initial scope.
- Backup is a consistent copy of the database file after the application stops, or a SQLite backup of a running database.

## Reconsider when

- More than one application process must write concurrently at a rate SQLite cannot serialize
- Operational policy requires a managed database server
- Point-in-time recovery beyond file snapshots becomes a business requirement

## References

- SQLite transactions: https://sqlite.org/lang_transaction.html
- SQLite isolation: https://sqlite.org/isolation.html
- SQLite write-ahead logging: https://www.sqlite.org/wal.html
- SQLite unique constraints: https://www.sqlite.org/lang_createtable.html

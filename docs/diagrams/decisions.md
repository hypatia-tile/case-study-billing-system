# Decision Views

## Application shape

```mermaid
flowchart TD
  req[Web UI, server-side billing rules, one organization] --> q1{Independent clients or separate release cycles?}
  q1 -->|no| mono[Modular monolith]
  q1 -->|yes| split[Separate frontend and API]
  mono --> q2{Keep domain rules outside the UI framework?}
  q2 -->|yes| chosen[Next.js adapters over TypeScript domain and application modules]
  q2 -->|no| reject[Rules embedded in pages: rejected]
```

## Persistence

```mermaid
flowchart TD
  need[Unique charges, atomic confirmation, idempotent results] --> q1{Need a database server for this scope?}
  q1 -->|no| sqlite[SQLite with explicit SQL and transactions]
  q1 -->|yes| postgres[PostgreSQL]
  need --> json[JSON or in-memory store]
  json --> rejected[Rejected: cannot enforce required constraints]
```

## Processor simulation

```mermaid
flowchart TD
  collect[Submit charge and receive result] --> q1{Must submission and result remain separate states?}
  q1 -->|yes| async[Pending request plus result handler]
  q1 -->|no| sync[Settle inside submit: rejected]
  async --> q2{Is a network stub required to test duplication and failure?}
  q2 -->|no| inproc[In-process simulator with deterministic outcomes]
  q2 -->|yes| http[Separate HTTP stub]
```

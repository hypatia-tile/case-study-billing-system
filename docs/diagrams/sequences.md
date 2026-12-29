# Interaction Sequences

## Generate charges

```mermaid
sequenceDiagram
  actor Operator
  participant UI as Billing UI
  participant App as Billing application
  participant Domain as Eligibility and charge rules
  participant Store as Persistence

  Operator->>UI: Generate charges for 2026-04
  UI->>App: Request billing run
  App->>Store: Load contracts and existing charges
  App->>Domain: Select eligible contracts and amounts
  Domain-->>App: Charge candidates with snapshots
  App->>Store: Insert charges under unique contract and period
  Store-->>App: Created or duplicate rejected
  App-->>UI: Created count, skipped count, missing review list
  UI-->>Operator: Review unconfirmed charges
```

## Confirm a batch

```mermaid
sequenceDiagram
  actor Manager
  participant App as Billing application
  participant Store as Persistence

  Manager->>App: Confirm selected charge identifiers
  App->>App: Verify manager role
  App->>Store: Begin transaction
  App->>Store: Load selected charges
  alt Every charge is UNCONFIRMED
    App->>Store: Mark each charge CONFIRMED and append transitions
    App->>Store: Commit
    App-->>Manager: Batch confirmed
  else Any charge is not confirmable
    App->>Store: Roll back
    App-->>Manager: No charge confirmed
  end
```

## Submit collection and apply a result

```mermaid
sequenceDiagram
  actor Operator
  participant App as Collection application
  participant Store as Persistence
  participant Processor as Simulated processor

  Operator->>App: Submit confirmed charge
  App->>Store: Create PENDING collection request if allowed
  App->>Processor: Send request reference and amount
  Processor-->>App: Accepted for processing
  Processor->>App: Deliver result with processor result id
  App->>Store: Begin transaction
  alt Result id already applied
    App->>Store: Commit no accounting change
    App-->>Processor: Duplicate acknowledged
  else Request is PENDING
    App->>Store: Finalize request and update charge collection outcome
    App->>Store: Append transition history
    App->>Store: Commit
  else Unknown or conflicting result
    App->>Store: Roll back
    App-->>Processor: Result rejected
  end
```

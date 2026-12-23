# Entity Lifecycles

## Customer

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: register
  ACTIVE --> ACTIVE: update details
  ACTIVE --> INACTIVE: deactivate when no active contract remains
  INACTIVE --> [*]
```

## Contract

```mermaid
stateDiagram-v2
  [*] --> ACTIVE: create for active customer
  ACTIVE --> ACTIVE: revise recurring amount
  ACTIVE --> TERMINATED: terminate
  TERMINATED --> [*]
```

## Charge

```mermaid
stateDiagram-v2
  [*] --> UNCONFIRMED: generate for eligible contract and period
  UNCONFIRMED --> UNCONFIRMED: modify amount or description
  UNCONFIRMED --> CANCELLED: cancel
  UNCONFIRMED --> CONFIRMED: manager confirms
  CONFIRMED --> CONFIRMED: collection attempts do not change billing state
  CANCELLED --> [*]
```

## Collection request

```mermaid
stateDiagram-v2
  [*] --> PENDING: submit confirmed outstanding charge
  PENDING --> SUCCEEDED: success result
  PENDING --> FAILED: failure result
  SUCCEEDED --> [*]
  FAILED --> [*]
```

A failed request does not change the charge billing state. The charge remains confirmed and outstanding, and a later retry creates a new collection request.

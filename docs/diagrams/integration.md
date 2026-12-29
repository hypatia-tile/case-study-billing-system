# External System Integration

The simulated payment processor is an in-process boundary with an explicit contract. It is not a real gateway.

```mermaid
sequenceDiagram
  participant Billing as Billing system
  participant Sim as Simulated processor

  Billing->>Sim: submit(requestId, chargeId, amountMinor)
  Sim-->>Billing: accepted
  Note over Sim: Outcome is chosen by deterministic simulation rules or by an operator-controlled result in the simulator console
  Sim->>Billing: result(requestId, processorResultId, outcome, failureReason)
  Billing-->>Sim: applied or duplicate acknowledged
```

## Contract

| Field | Meaning |
| --- | --- |
| requestId | Collection request identifier created by the billing system |
| amountMinor | Confirmed charge amount in integer minor units |
| processorResultId | Stable identifier of one processor result |
| outcome | `SUCCESS` or `FAILURE` |
| failureReason | Required when outcome is `FAILURE` |

The billing system treats result delivery as untrusted with respect to duplication and ordering, and trusted with respect to authentication of the local simulator boundary. Duplicate `processorResultId` values must not change totals.

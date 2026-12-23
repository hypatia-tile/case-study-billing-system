# State Transitions

## Charge billing state

```mermaid
flowchart TD
  gen[Generate] --> unconfirmed[UNCONFIRMED]
  unconfirmed -->|modify| unconfirmed
  unconfirmed -->|cancel| cancelled[CANCELLED]
  unconfirmed -->|manager confirm| confirmed[CONFIRMED]
  confirmed -->|cancel or edit| rejected1[Rejected]
  cancelled -->|confirm or edit| rejected2[Rejected]
  confirmed -->|collect| confirmed
```

## Derived collection state

```mermaid
flowchart TD
  confirmed[Charge CONFIRMED] --> outstanding[OUTSTANDING]
  outstanding -->|submit| pending[COLLECTION_PENDING]
  pending -->|success| collected[COLLECTED]
  pending -->|failure| outstanding
  collected -->|submit again| rejected[Rejected]
  pending -->|submit again| rejected
```

## Rejected transitions

The following requests are rejected and leave state unchanged:

- Confirm a cancelled or already confirmed charge
- Modify or cancel a confirmed charge
- Submit an unconfirmed, cancelled, collected, or already pending charge
- Apply a conflicting second final result to the same collection request
- Deactivate a customer who still has an active contract
- Create a contract for an inactive customer
- Reactivate a terminated contract

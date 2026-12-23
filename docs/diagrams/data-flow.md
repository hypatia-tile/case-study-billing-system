# Data Flow

```mermaid
flowchart LR
  customer[Current customer data] --> snapshot[Charge snapshot]
  contract[Contract and amount revisions] --> eligibility[Eligibility and amount selection]
  eligibility --> snapshot
  snapshot --> charge[Charge record]
  charge --> confirm[Confirmation]
  confirm --> obligation[Outstanding obligation]
  obligation --> request[Collection request]
  request --> result[Collection result]
  result --> totals[Collected and outstanding totals]
  charge --> history[State transition history]
  request --> history
```

Master data flows into a charge only at generation or explicit unconfirmed modification. Confirmed totals are calculated from charge snapshots and collection outcomes, not from current contract amounts.

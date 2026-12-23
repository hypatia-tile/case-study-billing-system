# Transaction Boundaries

```mermaid
flowchart TB
  subgraph batch[Batch confirmation transaction]
    read[Read selected charges]
    check[Reject unless every charge is UNCONFIRMED]
    write[Mark CONFIRMED and append history]
    read --> check --> write
  end

  subgraph result[Collection result transaction]
    idem[Check processor result identifier]
    finalize[Finalize request]
    settle[Update charge collection state]
    audit[Append history]
    idem --> finalize --> settle --> audit
  end

  subgraph generate[Single charge generation transaction]
    eligible[Recheck eligibility]
    insert[Insert charge with unique contract and period]
    eligible --> insert
  end
```

A period generation run repeats the single-charge transaction. It does not wrap every contract in one all-or-nothing transaction, because a repeatable run can fill any charge that was not created.

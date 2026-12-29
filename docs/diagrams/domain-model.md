# Conceptual Domain Model

```mermaid
erDiagram
  CUSTOMER ||--o{ CONTRACT : holds
  CONTRACT ||--o{ AMOUNT_REVISION : "amount history"
  CONTRACT ||--o{ CHARGE : "billed by period"
  CHARGE ||--o{ COLLECTION_REQUEST : "collection attempts"
  COLLECTION_REQUEST ||--o| COLLECTION_RESULT : "final outcome"
  BILLING_RUN ||--o{ CHARGE : generates
  INTERNAL_USER ||--o{ STATE_TRANSITION : performs

  CUSTOMER {
    string reference
    string name
    string status
  }
  CONTRACT {
    string serviceName
    date startDate
    date endDate
    string status
  }
  AMOUNT_REVISION {
    int amountMinor
    date effectiveFrom
  }
  CHARGE {
    string billingPeriod
    int amountMinor
    string billingState
    string customerNameSnapshot
  }
  COLLECTION_REQUEST {
    string status
  }
  COLLECTION_RESULT {
    string processorResultId
    string outcome
    string failureReason
  }
  BILLING_RUN {
    string billingPeriod
  }
  STATE_TRANSITION {
    string entityType
    string fromState
    string toState
  }
```

A payment obligation is not a separate entity. A confirmed charge is the obligation. Collection requests are attempts to settle that obligation.

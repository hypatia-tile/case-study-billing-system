# Business Workflows

## Periodic billing

```mermaid
flowchart TD
  start[Select billing period] --> generate[Generate charges]
  generate --> eligible{Contract eligible and not yet billed?}
  eligible -->|yes| create[Create UNCONFIRMED charge with snapshot]
  eligible -->|no| skip[Skip and keep existing charge if present]
  create --> review[Operator reviews charges and missing expected charges]
  skip --> review
  review --> action{Review action}
  action -->|correct| modify[Modify unconfirmed charge]
  action -->|withdraw| cancel[Cancel unconfirmed charge]
  action -->|accept| confirm[Manager confirms one charge or a batch]
  modify --> review
  cancel --> done[Charge remains historical and cancelled]
  confirm --> obligation[Confirmed charge becomes an outstanding obligation]
```

## Collection and retry

```mermaid
flowchart TD
  obligation[Confirmed outstanding charge] --> submit[Submit collection request]
  submit --> pending[Request PENDING]
  pending --> result{Processor result}
  result -->|success| collected[Charge COLLECTED]
  result -->|failure| failed[Record reason and return to OUTSTANDING]
  result -->|duplicate delivery| ignore[Acknowledge and leave totals unchanged]
  failed --> retry{Operator retries?}
  retry -->|yes| submit
  retry -->|no| outstanding[Amount remains outstanding]
```

## Exceptional billing path

```mermaid
flowchart TD
  run[Generation requested again] --> exists{Charge already exists for contract and period?}
  exists -->|yes| keep[Leave existing charge unchanged]
  exists -->|no and still eligible| create[Create missing unconfirmed charge]
  confirm[Manager submits batch confirmation] --> valid{Every selected charge unconfirmed?}
  valid -->|yes| all[Confirm all selected charges]
  valid -->|no| none[Confirm none and report the conflict]
```

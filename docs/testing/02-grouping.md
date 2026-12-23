# Stage 2: Grouping of Test Perspectives

## Grouping strategy

Perspectives are grouped by **business lifecycle**, with a secondary **quality and failure** group.

Lifecycle grouping fits this system because the main risks appear as a record moves from customer setup to contract, charge, confirmation, collection, and history. A purely technical grouping would hide business sequences such as “generate, confirm, fail, retry, succeed.” A purely quality grouping would scatter duplicate billing across integrity, concurrency, and functional lists.

## Groups

```mermaid
flowchart TD
  root[Test perspectives]
  root --> access[G1 Access and roles]
  root --> customer[G2 Customer lifecycle]
  root --> contract[G3 Contract lifecycle]
  root --> billing[G4 Billing lifecycle]
  root --> collection[G5 Collection lifecycle]
  root --> history[G6 History and reporting]
  root --> quality[G7 Integrity, concurrency, and security quality]

  access --> TP001[TP-001]
  access --> TP002[TP-002]
  access --> TP043[TP-043]
  customer --> TP003[TP-003]
  customer --> TP004[TP-004]
  customer --> TP005[TP-005]
  customer --> TP006[TP-006]
  customer --> TP007[TP-007]
  contract --> TP008[TP-008]
  contract --> TP009[TP-009]
  contract --> TP010[TP-010]
  contract --> TP011[TP-011]
  contract --> TP012[TP-012]
  contract --> TP013[TP-013]
  billing --> TP014[TP-014]
  billing --> TP015[TP-015]
  billing --> TP016[TP-016]
  billing --> TP018[TP-018]
  billing --> TP019[TP-019]
  billing --> TP020[TP-020]
  billing --> TP021[TP-021]
  billing --> TP022[TP-022]
  billing --> TP023[TP-023]
  billing --> TP025[TP-025]
  billing --> TP041[TP-041]
  collection --> TP026[TP-026]
  collection --> TP027[TP-027]
  collection --> TP028[TP-028]
  collection --> TP029[TP-029]
  collection --> TP030[TP-030]
  collection --> TP031[TP-031]
  collection --> TP032[TP-032]
  collection --> TP033[TP-033]
  history --> TP024[TP-024]
  history --> TP034[TP-034]
  history --> TP035[TP-035]
  quality --> TP017[TP-017]
  quality --> TP036[TP-036]
  quality --> TP037[TP-037]
  quality --> TP038[TP-038]
  quality --> TP039[TP-039]
  quality --> TP040[TP-040]
  quality --> TP042[TP-042]
```

## Overlaps

| Perspective | Primary group | Also relevant to | Why the overlap exists |
| --- | --- | --- | --- |
| TP-005 | Customer lifecycle | History | The customer change is the trigger; the snapshot invariant is the historical concern |
| TP-010 | Contract lifecycle | Billing | Amount revision is a contract action with a billing consequence |
| TP-016 | Billing lifecycle | Quality | Duplicate prevention is both a billing rule and a concurrency concern |
| TP-017 | Quality | Billing | Concurrent generation is tested as a quality risk of the same rule |
| TP-002 | Access | Billing | Role enforcement protects confirmation |
| TP-031 | Collection | Quality | Idempotency is a collection behavior and an integrity property |

Primary group assignment is used for planning. Overlap is retained so that a lifecycle test does not replace a concurrency or idempotency test.

## Gaps and redundancy review

- No perspective covered only visual layout. Layout defects are handled by exploratory review of operator workflows, not by a separate business perspective.
- TP-016 and TP-017 look similar. They remain separate because sequential reruns and concurrent runs fail in different ways.
- TP-036 and TP-042 overlap on invalid money. TP-036 covers representation and totals; TP-042 covers non-positive billing amounts. Both stay because one is a type invariant and the other is a business amount rule.
- Recoverability (NFR-RC-01) is verified by documentation and an operational check rather than by an automated perspective in this initial set. It is recorded as desirable additional coverage in Stage 3.

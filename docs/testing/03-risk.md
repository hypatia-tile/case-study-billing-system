# Stage 3: Risk Assessment and Prioritization

## Scoring

Each group is scored from 1 to 3 for business impact, likelihood, technical complexity, detectability, and recoverability.

For detectability, 3 means a failure is hard to notice during ordinary use. For recoverability, 3 means a failure is hard to repair after the fact. Higher totals indicate higher testing priority.

| Group | Impact | Likelihood | Complexity | Detectability | Recoverability | Total | Priority |
| --- | --- | --- | --- | --- | --- | --- | --- |
| G5 Collection lifecycle | 3 | 3 | 3 | 2 | 3 | 14 | Essential |
| G4 Billing lifecycle | 3 | 3 | 3 | 2 | 3 | 14 | Essential |
| G7 Integrity, concurrency, and security quality | 3 | 2 | 3 | 3 | 3 | 14 | Essential |
| G1 Access and roles | 3 | 2 | 2 | 2 | 2 | 11 | Essential |
| G6 History and reporting | 3 | 2 | 2 | 3 | 2 | 12 | Essential |
| G3 Contract lifecycle | 3 | 2 | 2 | 2 | 2 | 11 | Essential |
| G2 Customer lifecycle | 2 | 2 | 1 | 1 | 1 | 7 | Essential for history rules; ordinary search is lower risk |

Customer search has lower impact than snapshot preservation. G2 remains essential because deactivation and historical preservation protect BO-06.

## Essential coverage

The following must be automated before the corresponding feature is treated as complete:

- Authentication and manager-only confirmation
- Duplicate charge prevention, including concurrent generation
- Eligibility boundaries and amount selection
- Unconfirmed modification and cancellation
- Confirmed charge immutability
- Atomic batch confirmation
- Collection submission guards
- Success, failure, retry, and duplicate result handling
- Snapshot stability after master-data changes
- Integer money validation
- Transition history for confirmation and collection
- Outstanding and period summary agreement with stored charges

## Desirable additional coverage

- Seeded-volume performance check for NFR-PE-01
- Manual recoverability drill using the documented database copy procedure
- Exploratory review of keyboard access, empty states, and error wording
- Log inspection for secret leakage during a local sign-in

These remain desirable because they matter, but a failure is either easier to detect manually or less likely to corrupt billing totals.

## Prioritized perspective order

1. TP-016, TP-017, TP-021, TP-023, TP-031, TP-028, TP-029
2. TP-014, TP-015, TP-022, TP-026, TP-030, TP-011, TP-041
3. TP-001, TP-002, TP-005, TP-010, TP-035, TP-034
4. Remaining customer, contract, and reporting perspectives
5. Desirable operational and exploratory checks

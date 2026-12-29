# Stage 4: Test Design Techniques

Techniques were selected only after perspectives were identified, grouped, and prioritized. Not every common technique is used.

## Equivalence partitioning

**Addresses:** TP-003, TP-015, TP-026, TP-036, TP-042

**Why appropriate:** Many inputs fall into valid and invalid classes: customer status, charge state, amount sign, and authentication state.

**Defects intended:** Acceptance of an invalid class, or rejection of a valid class.

**Derivation:** For collection submission, partitions are confirmed outstanding, confirmed pending, confirmed collected, unconfirmed, and cancelled. One representative from each invalid partition is enough unless a boundary also exists.

**Limitations:** Partitioning does not by itself prove concurrent uniqueness or duplicate result handling.

## Boundary value analysis

**Addresses:** TP-009, TP-011, TP-041, TP-042

**Why appropriate:** Eligibility and amount rules change at dates and at the smallest positive amount.

**Defects intended:** Off-by-one errors on the first or last day of a period, and acceptance of zero.

**Derivation:** Contract start on the first day of the period, start on the last day, start on the day after the period, end on the first day, end on the day before the period, amount `1`, amount `0`, amount `-1`. Amount revision effective on the first day of the period and on the second day.

**Limitations:** Boundaries do not cover workflow sequencing.

## Decision table testing

**Addresses:** TP-014, TP-015, TP-026

**Why appropriate:** Eligibility and submission permission depend on combinations of conditions.

**Defects intended:** A rule that is correct for one condition and wrong when conditions combine.

**Derivation:** Eligibility conditions include customer active, contract active, period overlap, and absence of an existing charge. Submission conditions include billing state, collection state, and presence of a pending request. Impossible combinations are omitted; remaining combinations become conditions.

**Limitations:** Large tables are reduced to combinations that change the outcome. Rare UI combinations are left to scenario tests.

## State transition testing

**Addresses:** TP-019 to TP-023, TP-027 to TP-032, TP-037

**Why appropriate:** The domain model defines allowed and rejected transitions.

**Defects intended:** A forbidden transition succeeds, or an allowed transition fails to update related state.

**Derivation:** For each transition in the domain model, one test attempts the legal change and one test attempts a representative illegal change from the same state. Collection adds the sequence failure → retry → success.

**Limitations:** Transition tests do not replace summary reporting checks.

## Scenario-based testing

**Addresses:** TP-005, TP-010, TP-018, TP-024, TP-034, TP-035

**Why appropriate:** Several objectives are visible only across a workflow.

**Defects intended:** A locally correct step that breaks a later business outcome, such as renaming a customer and then reading a confirmed charge.

**Derivation:** Scenarios follow the SRS processes: onboard and contract, generate and review, confirm, collect, fail and retry, then inspect history and totals.

**Limitations:** Scenarios are few and must not be the only coverage of edge rules.

## Fault injection

**Addresses:** TP-017, TP-031, TP-033, TP-039

**Why appropriate:** Duplicate delivery, concurrent requests, and interrupted result application are not normal happy-path inputs.

**Defects intended:** Lost uniqueness under concurrency, double accounting on replay, and partial writes.

**Derivation:** Run two generation requests against the same database; deliver the same processor result twice; deliver a result for an unknown request; force result application to fail after the transaction starts, using a test seam at the repository boundary if needed.

**Limitations:** Injected faults cover identified failure modes. They do not simulate every operating-system crash.

## Exploratory testing

**Addresses:** Desirable UI coverage and NFR wording around understandable errors

**Why appropriate:** Operator efficiency and message clarity are difficult to reduce completely to scripted cases.

**Defects intended:** Confusing empty states, missing confirmation prompts, and errors that do not say what to correct.

**Derivation:** A session follows the operator and manager workflows on the running application and records findings.

**Limitations:** Exploratory testing is not a substitute for the essential automated checks.

## Techniques not selected

| Technique | Reason not selected |
| --- | --- |
| Pairwise testing | The important combinations are billing and collection rules with a small number of conditions. Decision tables cover them more directly |
| Property-based testing | Useful later for money summation, but the initial money rules are small and exact. Property tests may be added if amount calculations grow |
| Full combinatorial UI testing | The risk is in server-side rules, which are tested below the browser where possible |

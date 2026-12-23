# Traceability Matrix

This matrix links requirements and rules to design decisions, implementation, and verification. Test identifiers refer to the automated suite unless noted.

## Business objectives

| Objective | Requirements | Verification |
| --- | --- | --- |
| BO-01 Reduce missed billing | FR-BIL-01, FR-BIL-04 | TP-014, TP-018; billing review page |
| BO-02 Reduce duplicate billing | FR-BIL-02, BR-01 | TP-016, TP-017 |
| BO-03 Review before confirmation | FR-BIL-07, FR-ACC-03 | TP-002, TP-022 |
| BO-04 Track collection status | FR-COL-03, FR-BIL-10 | TP-027, TP-028, TP-029 |
| BO-05 Identify unsuccessful collections | FR-COL-04, FR-COL-05 | TP-029, collections page |
| BO-06 Preserve history | FR-BIL-12, FR-HIS-01, BR-10 | TP-005, TP-010 |
| BO-07 Revenue visibility | FR-COL-08, FR-COL-09, FR-BIL-11 | TP-024, TP-034 |

## Functional requirements

| Requirement | Implementation | Verification |
| --- | --- | --- |
| FR-ACC-01 | `src/middleware.ts`, `src/app/session.ts` | Manual system check of redirect to `/login`; TP-001 |
| FR-ACC-02, FR-ACC-03 | `assertCanConfirmCharge`, confirmation actions | TP-002 |
| FR-CUS-01 to FR-CUS-04 | `customerService`, customer pages | TP-003, TP-004 |
| FR-CUS-05 to FR-CUS-07 | `deactivateCustomer` | TP-006, TP-007 |
| FR-CON-01 to FR-CON-06 | `contractService`, contract pages | TP-008 to TP-013 |
| FR-BIL-01 to FR-BIL-04 | `generateCharges`, billing review page | TP-014 to TP-018, TP-041 |
| FR-BIL-05, FR-BIL-06, FR-BIL-13 | `modifyCharge`, `cancelCharge` | TP-019 to TP-021, TP-025 |
| FR-BIL-07, FR-BIL-08 | `confirmCharges` | TP-022, TP-023 |
| FR-BIL-09 to FR-BIL-12 | charge list and detail pages, snapshot columns | TP-005, TP-024 |
| FR-COL-01 to FR-COL-07, FR-COL-10 | `collectionService`, simulator page | TP-026 to TP-033 |
| FR-COL-08, FR-COL-09 | `collectionSummary`, collections page | TP-034 |
| FR-HIS-01 to FR-HIS-03 | `state_transitions`, charge history | TP-035 |

## Business rules and invariants

| Rule or invariant | Implementation | Verification |
| --- | --- | --- |
| BR-01, INV-05 | Unique index `charges(contract_id, billing_period)` | TP-016, TP-017, TP-025 |
| BR-02, INV-04 | `src/domain/money.ts`, integer columns | TP-036, TP-042 |
| BR-03, BR-04 | `src/domain/eligibility.ts` | TP-014, TP-015, TP-041 |
| BR-05 | `amountForBillingPeriod` | TP-011 |
| BR-06, BR-07, INV-07 to INV-09 | `src/domain/transitions.ts` | TP-019 to TP-021 |
| BR-08, BR-16, BR-17 | `assertCanSubmitCollection`, pending unique index | TP-026, TP-030 |
| BR-09, INV-13 | `processed_results` | TP-031 |
| BR-10, INV-06 | Charge snapshot columns | TP-005, TP-010 |
| BR-11, INV-12 | Failure returns charge to `OUTSTANDING` | TP-029 |
| BR-12, INV-16 | Transition guards | TP-037 and rejected-transition tests |
| BR-18 | Batch confirmation transaction | TP-023 |
| BR-19, INV-15 | `deactivateCustomer` | TP-007 |
| BR-20 | Termination updates contract dates only | TP-012, TP-013 |

## Non-functional requirements

| Requirement | Implementation | Verification |
| --- | --- | --- |
| NFR-DI-01, NFR-DI-02 | Integer money and unique indexes | Unit and concurrency tests |
| NFR-CC-01, NFR-CC-02 | Unique constraints and row versions | TP-017; version conflict handling in services |
| NFR-ID-01 | Duplicate result short-circuit | TP-031 |
| NFR-SE-01 to NFR-SE-03 | Session cookie and scrypt hashes | Auth integration test; login flow |
| NFR-AU-01 | `recordTransition` | TP-035 |
| NFR-RE-01 | Result application transaction | Collection service transaction |
| NFR-MA-01, NFR-TE-01 | Domain modules and processor fake | Unit tests and integration tests |
| NFR-DV-01 | Nix flake and documented commands | `docs/development/environment.md` |
| NFR-PE-01 | Indexed period queries | Desirable seeded measurement |
| NFR-RC-01, NFR-OB-01 | Backup notes and structured logs | Documentation and log inspection |

## Architectural decisions

| Decision | Related tests |
| --- | --- |
| ADR-002 SQLite transactions and uniqueness | TP-016, TP-017, TP-023, TP-031 |
| ADR-003 integer money | TP-036, TP-042 |
| ADR-004 local sessions and roles | TP-001, TP-002, TP-038 |
| ADR-005 separate result handling | TP-027, TP-031, TP-032 |

## Automated test inventory

| Test file | Perspectives covered |
| --- | --- |
| `tests/unit/domain.test.ts` | TP-002, TP-011, TP-022, TP-026, TP-036, TP-041, TP-042 |
| `tests/integration/billing.test.ts` | TP-003, TP-005, TP-007, TP-010, TP-012, TP-014 to TP-016, TP-018 to TP-021, TP-023, TP-025, TP-026, TP-028 to TP-032, TP-035, TP-038 |
| `tests/integration/concurrency.test.ts` | TP-017 |

Perspectives that remain primarily verified through the running interface, and are listed as such rather than claimed as fully automated, are TP-001, TP-004, TP-024, TP-027, TP-034, and TP-043. The application pages implement those behaviors, and the completion review exercises them on the running system.

# Documentation Index

This repository contains the Billing and Collection Management System and the engineering record that produced it.

Readers who want to understand the system before reading code should follow the order below. Readers who want to run the application can start with [development setup](development/environment.md) and return here for design rationale.

## Suggested reading order

1. [Project plan](planning/project-plan.md) — how the work was sequenced and which decisions were made autonomously.
2. [Software Requirements Specification](requirements/srs.md) — problem, scope, use cases, requirements, business rules, and acceptance criteria.
3. [Domain model](domain/domain-model.md) — concepts, invariants, lifecycles, and the distinction between obligations and collection attempts.
4. [Diagrams](diagrams/README.md) — context, workflows, states, sequences, architecture, and transactions.
5. [Architecture Decision Records](decisions/README.md) — technology, persistence, money representation, authorization, and processor simulation.
6. [System architecture](architecture/architecture.md) — boundaries, modules, transactions, security, and observability.
7. [Test plan](testing/test-plan.md) — test perspectives, grouping, risk, design techniques, and execution strategy.
8. [Traceability matrix](traceability/matrix.md) — links from requirements and rules to implementation and tests.
9. [Development environment](development/environment.md) — prerequisites, startup, database initialization, tests, and builds.
10. [Application source](../src/) — domain rules, application services, persistence, and the operator interface.

## Document purposes

| Path | Purpose |
| --- | --- |
| `docs/planning/` | Project sequencing and decision policy |
| `docs/requirements/` | Business and system requirements, independent of implementation |
| `docs/domain/` | Domain concepts and invariants discovered before schema design |
| `docs/diagrams/` | Text diagrams that show actual structure and behavior |
| `docs/decisions/` | Significant decisions, alternatives, and reconsideration conditions |
| `docs/architecture/` | System structure derived from requirements and domain constraints |
| `docs/testing/` | What must be verified, why it matters, and how tests are designed |
| `docs/traceability/` | Mapping from requirements to code and verification |
| `docs/development/` | How to reproduce the environment and run the system |

## Terminology

All documents use the glossary in the [SRS](requirements/srs.md#domain-glossary). Implementation names may be more specific, but they must not change the meaning of those terms.

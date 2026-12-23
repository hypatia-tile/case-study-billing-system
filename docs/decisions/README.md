# Architecture Decision Records

Each record states the problem, constraints, alternatives, evaluation, decision, consequences, and when the decision should be reconsidered.

| ADR | Decision |
| --- | --- |
| [ADR-001](ADR-001-technology-selection.md) | Use a TypeScript Next.js modular monolith |
| [ADR-002](ADR-002-persistence.md) | Use SQLite with explicit SQL and database transactions |
| [ADR-003](ADR-003-money.md) | Represent money as integer minor units |
| [ADR-004](ADR-004-authentication.md) | Use local accounts, hashed passwords, and signed session cookies |
| [ADR-005](ADR-005-processor-simulation.md) | Simulate the payment processor in process with an explicit result contract |
| [ADR-006](ADR-006-development-environment.md) | Use a Nix flake as the reproducible development environment |

Decision comparison views are also collected in [docs/diagrams/decisions.md](../diagrams/decisions.md).

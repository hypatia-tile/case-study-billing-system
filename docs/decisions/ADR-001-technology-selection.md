# ADR-001: Technology Selection

- Status: Accepted
- Date: 2026-12-23

## Problem

The system needs a web interface for operators and managers, server-side enforcement of billing rules, and a testable domain layer. Next.js was named as an initial candidate, not as a requirement. The stack must be chosen after the domain and quality requirements are known.

## Constraints

- One organization, interactive business users, modest data volume (ASM-07)
- Strong consistency for charge uniqueness, confirmation, and collection results
- No real payment integration
- Reproducible local development
- Domain rules must be testable without a browser
- Avoid distributed infrastructure that the requirements do not justify

## Alternatives considered

| Alternative | Summary |
| --- | --- |
| A. Next.js App Router modular monolith | One TypeScript application. React pages call application services. Domain modules do not import Next.js |
| B. Separate React SPA and Node HTTP API | Two deployable applications and an explicit network API between them |
| C. Server-rendered Node application without a component framework | Fastify or similar, with HTML templates |
| D. Django modular monolith | Python web framework with ORM, forms, and server-rendered pages |

## Evaluation criteria

Fitness for billing workflows, architectural simplicity, development experience, testability, maintainability, data consistency, operational complexity, deployment requirements, and educational value.

## Comparison

| Criterion | A. Next.js monolith | B. SPA plus API | C. Template Node app | D. Django |
| --- | --- | --- | --- | --- |
| Business UI | Strong for forms, lists, and server-rendered pages | Strong, with more client state | Adequate, more manual UI work | Strong |
| Simplicity | One process and one language | Two application surfaces | One process, thinner UI conventions | One process |
| Testability | High if domain stays outside the framework | High, plus API contract tests | High | High |
| Data consistency | Handled in server-side transactions | Same, if the API owns transactions | Same | Same |
| Operational complexity | Low | Higher | Low | Low |
| Educational value | Shows a UI framework used as an adapter | Shows API separation that this scope does not need | Shows minimal web architecture | Shows a batteries-included framework |

## Decision

Select alternative A: a TypeScript Next.js App Router application organized as a modular monolith.

Next.js is accepted because it satisfies the web interface requirement and can host server-side transactions in one process. It is not accepted as the place where billing rules live. Domain and application modules remain plain TypeScript so that eligibility, money, state transitions, and idempotency can be tested without rendering pages.

A separate frontend and backend was rejected because the system has one user community, one consistency boundary, and no independent client release cycle. Django was rejected only after comparison, not because it is unsuitable. The deciding factors were a single TypeScript codebase for domain, tests, and UI, and the ability to evaluate the named Next.js candidate on the actual requirements.

## Consequences

- Pages and route handlers are adapters. They authenticate, validate input, call application services, and present results.
- Application services own use-case orchestration and transaction boundaries.
- Domain modules own invariants and state transitions.
- Persistence is accessed through repositories, not from React components.
- The team must resist putting uniqueness, confirmation, or collection rules only in the user interface.

## Reconsider when

- A second independently deployed client needs a stable public API
- Write volume exceeds what a single Node process and the chosen database can serialize
- The organization requires a Python operational standard

## References

- Next.js App Router documentation: https://nextjs.org/docs/app
- Next.js installation and Node.js requirement: https://nextjs.org/docs/app/getting-started/installation

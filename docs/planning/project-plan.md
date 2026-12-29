# Project Plan

## Purpose

This plan records how the Billing and Collection Management System will be developed as both a working application and an observable software engineering case study.

The repository starts from an empty project containing only a title. Engineering work therefore proceeds from requirements discovery through implementation and verification, with each stage leaving reviewable artifacts.

## Starting point

| Item | Observation |
| --- | --- |
| Repository | `case-study-billing-system` |
| Initial contents | `README.md` containing the repository name |
| Existing application code | None |
| Existing requirements documents | None |
| Existing tests | None |

The initial business brief supplied to the project is treated as source input. The Software Requirements Specification restates that input so that later readers do not need the original brief.

## Engineering sequence

Work proceeds in the following order. Later stages may revise earlier documents when implementation or analysis reveals a gap. Outdated decisions are revised rather than preserved for consistency with history.

1. **Requirements specification.** Produce a self-contained SRS that separates explicit requirements, derived requirements, assumptions, constraints, and open questions.
2. **Domain analysis.** Model concepts, lifecycles, invariants, and consistency boundaries before choosing a database schema.
3. **Visual modeling.** Capture context, workflows, states, and interactions in version-controlled diagrams.
4. **Technology selection.** Evaluate candidate stacks, including Next.js, against the identified requirements. Record the decision in an Architecture Decision Record.
5. **Architecture and test planning.** Design system structure and test perspectives together. Testing concerns influence module boundaries, transactions, idempotency, and authorization.
6. **Reproducible environment.** Establish a pinned development environment and document startup, test, and build commands.
7. **Incremental implementation.** Deliver vertical slices. Each slice identifies requirements, domain rules, decisions, test perspectives, and acceptance criteria before code is written.
8. **Traceability and completion review.** Confirm that implemented behavior is linked to requirements and verification, and that a new developer can run the project from the documentation.

## Decision policy

Low-risk and reversible decisions are made during analysis and recorded as assumptions or Architecture Decision Records.

Clarification would be requested if an ambiguity changed one of the following:

- Whether a confirmed charge can be reversed or credited
- Whether partial payment is in scope
- Whether billing is calendar-month or anniversary-based in a way that changes the domain model
- Whether real payment integration is required

Those topics are resolved in the SRS by explicit assumptions and scope statements, because the project brief already excludes real financial transactions and complex accounting, and because the case study asks for reasonable autonomous decisions.

## Commit boundaries

Commits follow engineering stages rather than a single final delivery:

- Project plan and documentation index
- Requirements specification
- Domain model and diagrams
- Technology selection and architecture decisions
- Architecture design and test planning
- Development environment
- Implementation increments
- Traceability and completion updates

## Success criteria

The project is complete when the completion criteria in the case study brief are met: agreed functionality works, business rules are enforced, the simulated collection workflow runs end to end, decisions and diagrams match the implementation, tests cover critical risks, requirements are traceable, and the environment is reproducible from a fresh checkout.

## Reading next

Continue with the [documentation index](../README.md) and the [Software Requirements Specification](../requirements/srs.md).

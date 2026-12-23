# Diagrams

Diagrams in this directory are Mermaid sources. They describe the designed and implemented system. When implementation changes a relationship, state, or interaction, the corresponding diagram is updated in the same change.

| Diagram | Purpose |
| --- | --- |
| [System context](system-context.md) | People and external systems that interact with the application |
| [Use cases](use-cases.md) | Actor goals and their relationships |
| [Business workflows](business-workflows.md) | Billing and collection processes, including exceptional paths |
| [Conceptual domain model](domain-model.md) | Concepts, relationships, and cardinalities |
| [Entity lifecycles](lifecycles.md) | Customer, contract, charge, and collection request lifecycles |
| [State transitions](state-transitions.md) | Allowed and rejected business state changes |
| [Interaction sequences](sequences.md) | Charge generation, confirmation, and collection result handling |
| [System architecture](architecture.md) | Modules and dependency direction |
| [Data flow](data-flow.md) | How billing and collection data move through the system |
| [Transaction boundaries](transactions.md) | Operations that must commit atomically |
| [External integration](integration.md) | Simulated payment processor contract |
| [Deployment topology](deployment.md) | Runtime processes and local persistence |
| [Decision views](decisions.md) | Comparisons that led to architectural choices |

Diagrams that support a specific decision are also referenced from the relevant Architecture Decision Record.

# System Context

The billing system is the system of record for customers, contracts, charges, and collection outcomes. Operators and managers use it directly. The simulated payment processor is the only external system.

```mermaid
C4Context
title Billing and Collection Management System context

Person(operator, "Business operator", "Maintains customers and contracts, prepares charges, submits collections")
Person(manager, "Manager", "Confirms charges and reviews collection outcomes")
System(billing, "Billing and Collection Management System", "Records customers, contracts, charges, and collection results")
System_Ext(processor, "Simulated Payment Processor", "Returns collection success or failure without moving money")

Rel(operator, billing, "Maintains billing data and submits collections")
Rel(manager, billing, "Reviews and confirms charges, monitors collections")
Rel(billing, processor, "Sends collection requests")
Rel(processor, billing, "Returns collection results")
```

Customers appear in billing records but do not use the system. No bank, card network, or accounting ledger is connected.

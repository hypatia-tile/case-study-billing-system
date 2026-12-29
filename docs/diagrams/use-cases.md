# Use Case Relationships

```mermaid
flowchart LR
  operator[Operator]
  manager[Manager]
  processor[Simulated processor]

  subgraph customers[Customer management]
    UC02[UC-02 Register customer]
    UC03[UC-03 Search customers]
    UC04[UC-04 View customer]
    UC05[UC-05 Update customer]
    UC06[UC-06 Deactivate customer]
  end

  subgraph contracts[Contract management]
    UC07[UC-07 Create contract]
    UC08[UC-08 Change amount]
    UC09[UC-09 Terminate contract]
  end

  subgraph billing[Billing management]
    UC10[UC-10 Generate charges]
    UC11[UC-11 Review charges]
    UC12[UC-12 Modify charge]
    UC13[UC-13 Cancel charge]
    UC14[UC-14 Confirm charges]
    UC15[UC-15 Browse charges]
  end

  subgraph collection[Collection management]
    UC16[UC-16 Submit collection]
    UC17[UC-17 Process result]
    UC18[UC-18 Retry collection]
    UC19[UC-19 View outstanding]
    UC20[UC-20 Summarize results]
  end

  UC21[UC-21 Investigate history]
  UC01[UC-01 Sign in]

  operator --> UC01
  manager --> UC01
  operator --> customers
  operator --> contracts
  operator --> UC10
  operator --> UC11
  operator --> UC12
  operator --> UC13
  operator --> UC15
  operator --> collection
  operator --> UC21
  manager --> customers
  manager --> contracts
  manager --> billing
  manager --> collection
  manager --> UC21
  processor --> UC17
  UC14 -. requires manager .-> manager
  UC18 --> UC16
  UC11 --> UC12
  UC11 --> UC13
  UC11 --> UC14
```

Confirmation is the only billing action reserved for managers. Managers may also perform operator actions.

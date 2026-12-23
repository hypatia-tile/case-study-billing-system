# System Architecture

```mermaid
flowchart TB
  browser[Browser: operator or manager]
  ui[Next.js pages and route handlers]
  app[Application services]
  domain[Domain modules]
  repo[SQLite repositories]
  db[(SQLite database)]
  sim[Simulated processor adapter]
  auth[Session and password module]

  browser --> ui
  ui --> auth
  ui --> app
  app --> domain
  app --> repo
  app --> sim
  repo --> db
  sim --> app
```

Dependencies point from adapters toward application services and domain modules. Domain modules do not import Next.js or SQLite.

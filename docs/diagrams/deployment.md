# Deployment Topology

```mermaid
flowchart LR
  user[Operator or manager browser] --> node[Node.js process running the Next.js application]
  node --> sqlite[(SQLite database file)]
  node --> sim[In-process simulated processor]
```

The initial deployment has one application process and one database file. There is no separate processor host, cache, or worker. Backup copies the database file after a consistent shutdown, or uses a SQLite backup while the documented procedure is followed.

# Development Environment

This project uses a Nix flake as the reproducible development environment. Application libraries are pinned by `package-lock.json`. Tool versions for Node.js, npm, the native compiler toolchain, and SQLite are pinned by `flake.lock`.

## Prerequisites

- Nix with flakes enabled
- Git

No separately installed Node.js, npm, or SQLite is required when the documented Nix commands are used.

Install Nix from the official instructions: https://nixos.org/download.html

Enable flakes if they are not already enabled:

```bash
mkdir -p ~/.config/nix
echo 'experimental-features = nix-command flakes' >> ~/.config/nix/nix.conf
```

## Enter the environment

```bash
nix develop
```

The shell provides Node.js 22, npm, Python, a C compiler, and SQLite. Native dependency installation for `better-sqlite3` uses that compiler toolchain.

## Install dependencies

From the repository root, inside `nix develop`:

```bash
npm ci
```

Use `npm ci` for a lockfile-faithful install. `npm install` is acceptable only when intentionally updating dependencies.

## Initialize the database

```bash
npm run db:setup
```

This creates `data/billing.sqlite`, applies the schema, and seeds demonstration staff accounts and sample customers if they are not already present.

Demonstration accounts for local use only:

| Username | Password | Role |
| --- | --- | --- |
| `operator` | `operator-pass` | Operator |
| `manager` | `manager-pass` | Manager |

These passwords are local fixtures. They are not production credentials.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `DATABASE_PATH` | `./data/billing.sqlite` | SQLite database file |
| `SESSION_SECRET` | `local-development-session-secret` | Signs session cookies |
| `PORT` | `3000` | HTTP port |

Copy `.env.example` only if a local override is needed. The application reads process environment variables and otherwise uses the defaults above.

## Run the application

```bash
npm run db:setup
npm run dev
```

Open `http://localhost:3000` and sign in.

For a production-style local run:

```bash
npm run build
npm start
```

## Tests

```bash
npm test
```

Tests create temporary SQLite databases and do not use the development database. The simulated processor is controlled by the test or by the in-application simulator console.

## Type checking

```bash
npm run typecheck
```

## Recoverability

Stop the application, then copy `data/billing.sqlite` to a safe location. Restore by replacing the database file while the application is stopped. WAL sidecar files, if present, must be copied with the database or checkpointed first.

## Why Nix rather than Docker

The runtime is one Node.js process and one SQLite file. A Nix shell pins the toolchain without requiring a container runtime or a database service. See [ADR-006](../decisions/ADR-006-development-environment.md).

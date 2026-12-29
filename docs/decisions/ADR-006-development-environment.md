# ADR-006: Reproducible Development Environment

- Status: Accepted
- Date: 2026-12-23

## Problem

A fresh checkout must be buildable and testable without undocumented global tools (NFR-DV-01, CON-03). The case study allows Nix or Docker.

## Constraints

- The application uses Node.js and a native SQLite binding
- SQLite does not require a database server
- Contributors need pinned tool versions and documented commands

## Alternatives considered

| Alternative | Summary |
| --- | --- |
| A. Nix flake development shell | Pins Node.js, npm, and native build tools in `flake.lock` |
| B. Docker Compose | Pins an application image and is useful when services must run in containers |
| C. Nix plus Docker | Useful if both toolchain pinning and containerized services are required |
| D. Documented global Node.js only | Simple, but depends on whatever Node version the machine already has |

## Decision

Use a Nix flake as the primary reproducible environment. The flake provides Node.js and the compiler toolchain needed to install native dependencies. Application libraries remain pinned by the npm lockfile.

Docker is not required because there is no separate database service, queue, or multi-process runtime in the initial architecture. Combining Nix and Docker would add operational steps without improving the consistency guarantees this system needs.

## Consequences

- Documented commands start from `nix develop`.
- The flake lockfile and npm lockfile are both committed.
- A machine without Nix must install Nix before using the documented path.
- If a future architecture adds a database server, this decision should be revisited and Docker may become justified.

## Reconsider when

- The runtime gains a service that is impractical to provide from the Nix shell alone
- Deployment packaging requires a container image

## References

- Nix flakes: https://nix.dev/concepts/flakes.html
- `nix develop`: https://nix.dev/manual/nix/stable/command-ref/new-cli/nix3-develop

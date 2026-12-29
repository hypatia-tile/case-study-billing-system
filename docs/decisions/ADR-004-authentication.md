# ADR-004: Authentication and Authorization

- Status: Accepted
- Date: 2026-12-23

## Problem

Business functions must be limited to signed-in staff, and charge confirmation must be limited to managers (FR-ACC-01 to FR-ACC-03, NFR-SE-01 to NFR-SE-03).

## Constraints

- Internal users only; no customer login
- Two roles
- No external identity provider is required
- Passwords must not be stored in recoverable form
- Authorization must be enforced on the server

## Alternatives considered

| Alternative | Summary |
| --- | --- |
| A. Local accounts, scrypt password hashes, signed session cookie | Small, self-contained, sufficient for staff users |
| B. External identity provider | Stronger enterprise integration, unnecessary operational dependency |
| C. UI-only role hiding | Insufficient because requests can bypass the interface |

## Decision

Use local staff accounts provisioned by seed data. Store passwords with Node.js `crypto.scrypt` and a unique salt. Compare hashes with a timing-safe equality check. After sign-in, issue an HTTP-only session cookie signed with a server secret.

Every business operation checks authentication. Confirmation also checks the manager role. Hiding a button is never the only control.

## Consequences

- Seeded demonstration accounts are documented for local use and are not production credentials.
- Session invalidation is logout or cookie expiry.
- The session secret is configuration, not source code committed as a real secret. Local development may use a documented development default.
- Public self-registration is not provided.

## Reconsider when

- The organization requires single sign-on
- More roles or finer permissions become necessary
- Accounts must be managed through an administrative workflow beyond seed data

## References

- Node.js `crypto.scrypt`: https://nodejs.org/api/crypto.html

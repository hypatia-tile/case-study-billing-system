# ADR-003: Money Representation

- Status: Accepted
- Date: 2026-12-23

## Problem

BR-02 requires billing amounts without floating-point rounding errors. The system also assumes a single currency (ASM-01).

## Constraints

- One currency
- Amounts must be comparable, summable, and persistable exactly
- The user interface must accept and display amounts without converting through binary floating point

## Alternatives considered

| Alternative | Summary |
| --- | --- |
| A. Integer minor units | Store yen as integers. JPY has no subunit in this system |
| B. Decimal string or decimal library | Exact decimal arithmetic with more conversion code |
| C. JavaScript `number` as yen or fractional currency | Convenient and unsafe for money |

## Decision

Represent money as an integer number of minor units. For the assumed currency `JPY`, one minor unit is one yen. Domain functions reject non-integers, zero, and negative billing amounts. Totals are integer sums.

The user interface accepts whole-yen amounts as digit strings and converts them with integer parsing. It does not use floating-point multiplication.

## Consequences

- Database columns for money are integers.
- Tests can assert exact totals.
- Introducing a subunit currency later requires an explicit currency exponent, not a silent change to floating point.
- Multi-currency remains out of scope.

## Reconsider when

- The organization must bill in a currency with fractional minor units
- Tax or proration introduces rounding policy that integers alone do not define

## References

- IEEE 754 binary floating point cannot represent every decimal fraction exactly. This decision avoids that representation for money rather than documenting a rounding workaround.

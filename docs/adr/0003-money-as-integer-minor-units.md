# 0003. Money is an integer count of paisa

Status: accepted

## Context

The SRS requires amounts to be converted to each provider's format without rounding errors.
Providers disagree on format: some want paisa as an integer, others a decimal rupee string.

## Decision

- `Money` holds a `bigint` count of minor units and a currency. It never holds a float.
- Parsing accepts an exact decimal string (or a number whose string form is exact). Extra
  precision, negatives, exponents and float noise such as `0.30000000000000004` are rejected,
  never rounded.
- Amounts are never negative. Subtracting more than is held is an error.
- Only PKR is supported. UBL's guide examples use AED, which is an open item in the SRS, so no
  other currency is added until it is confirmed.
- Each provider module asks `Money` for the format it needs (`toMinorString`, `toDecimalString`).

## Consequences

- No rounding bugs, and amounts survive JSON round trips as strings.
- Callers pass strings. Passing a computed float fails loudly instead of charging the wrong amount.
- Adding a currency means extending the exponent table and revisiting the provider formats.

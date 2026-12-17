# 0003. Money is an integer count of paisa

Status: accepted

## Context

The SRS requires amounts to be converted to each provider's format without rounding errors.
Provider APIs can expect different amount formats, such as whole paisa or a decimal string.

## Decision

- `Money` holds a `bigint` count of minor units and a currency. It never holds a float.
- Parsing accepts an exact decimal string (or a number whose string form is exact). Extra
  precision, negatives, exponents and float noise such as `0.30000000000000004` are rejected,
  never rounded.
- Amounts are never negative. Subtracting more than is held is an error.
- Only PKR is supported. Another currency is added only when a provider needs it and its
  details are confirmed.
- Each provider module asks `Money` for the format it needs (`toMinorString`, `toDecimalString`).

## Consequences

- No rounding bugs, and amounts survive JSON round trips as strings.
- Callers pass strings. Passing a computed float fails loudly instead of charging the wrong amount.
- Adding a currency means extending the exponent table and revisiting the provider formats.

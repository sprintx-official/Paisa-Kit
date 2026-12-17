# 0001. No code comments, JSDoc only on the public API

Status: accepted

## Context

Comments drift away from the code, repeat what the code already says, or excuse a hacky
implementation so it spreads. PaisaKit is also a published package, so people who never open
our source still need documentation of the functions they call.

## Decision

- Plain comments (`//` and `/* */`) are banned everywhere, including tests, scripts and configs.
- JSDoc (`/** */`) is allowed only on exported declarations of the public API, and on the members
  of those declarations. It is the documentation shown in editors, so it describes what a caller
  needs: what it does, each `@param`, what it `@returns`, and `@throws` when relevant.
- JSDoc is required on every exported function, class, method, interface and type alias in
  `packages/*/src`, with a description for every parameter and the return value.
- A comment is handled by its kind:
  - Repeats the code: delete it.
  - Stale: delete it.
  - Excuses a hacky implementation: delete it and file an issue to fix the implementation.
  - Records an important, non-obvious decision: move it into an ADR in this folder.
- The rule is enforced by the local ESLint rule `local/no-comments` and by `eslint-plugin-jsdoc`.
- Each file may hold at most 400 lines of code.

## Consequences

- Reasons live in ADRs, where they can be reviewed and found, not scattered through the code.
- Code has to explain itself through names and structure.
- Disabling a lint rule with a comment is impossible, so a rule is either fixed or changed in
  `eslint.config.js` through review.
- Internal helpers get no documentation. If one needs an explanation, rename it or split it.

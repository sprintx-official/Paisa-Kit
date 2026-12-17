# PaisaKit: Coding Conventions

The rules we hold ourselves to in this codebase. `CLAUDE.md` at the repo root is the terse, AI-facing version of these same rules. This doc is the human-readable reference. When the two disagree, fix both. Branch names, commit messages and hooks are in [CONTRIBUTING.md](../CONTRIBUTING.md).

## File layout

- **Core** — `packages/core/src/`: money, errors, states, types, safe HTTP, logger, signatures, callback handler.
- **Providers** — `packages/<provider>/src/`, one package per provider, built only on `@paisakit/core`.
- **Adapters** — `packages/<framework>/src/`, thin wrappers over the shared callback handler.
- **Testing** — `packages/testing/`: mock gateway and reference mock provider.
- **Spec** — `spec/providers/<id>/` with `provider.json` and `vectors/*.json`. Format in `spec/README.md`.
- **Tests** — `packages/<name>/test/*.test.ts`.
- **Docs and examples** — `apps/`.
- **Decisions** — `docs/adr/`.
- **Shared code** — promote to `core` only when 3 or more packages need it. Two callers is a coincidence, three is a pattern.

## File naming

All source files are **kebab-case**: `callback.ts`, `jazzcash-client.ts`, `check-branch.mjs`. Never `PascalCase.ts` or `camelCase.ts`. Config files keep their tool-defined names (`tsconfig.json`, `eslint.config.js`).

## File size

Max **400 lines of code** per file (blank lines and comments do not count). ESLint fails above it. Split by responsibility before you reach the cap.

## Provider package pattern

Every provider package exposes one factory that returns a `PaymentProvider` from `@paisakit/core`.

- **Spec first.** Write `spec/providers/<id>/provider.json` and signature and amount vectors before the code. Take example values from sandbox results and replace real ids and secrets with fictional ones.
- **Config** is validated up front and `environment` defaults to sandbox. Merchant keys come from the caller and are never logged.
- **One attempt.** Charges and refunds are sent once. A timeout becomes status `pending`. Never retry automatically.
- **Verification.** `verifyCallback` returns a `VerifiedPayment` only after the provider's own verification method (signed hash, finalization call or status check). A bad signature throws `SIGNATURE_INVALID`.
- **Capabilities.** Set `capabilities` honestly and leave unsupported operations undefined. Do not fake a feature a provider lacks.
- **Amounts** use `Money` and its `toMinorString()` or `toDecimalString()`. No floats.
- **Signatures** use `hmac`, `hash` and `safeEqual` from core. Never compare signatures with `===`.
- **Unknowns.** Missing guide details are open items. Ask, do not guess.

## Adapter pattern

An adapter only translates its framework's request into `CallbackInput`, calls the handler from `createCallbackHandler`, and translates the `CallbackResponse` back. No business logic, no provider logic, no logging of bodies. Examples under `apps/` must run.

## Errors and results

- Throw `PaisaKitError` with a stable `code`. Messages are human-readable and never contain secrets.
- An unknown outcome is never thrown. It is returned as `pending`.
- Only a `VerifiedPayment` may be used to mark an order paid.

## Logging

Use the logger from core. It redacts keys, passwords, tokens, CNIC and mobile numbers before anything is written. Never use `console.log` (ESLint enforces it). Never log request or response bodies.

## Money

Amounts are `Money`: an integer count of paisa. Pass amounts as decimal strings. Never do arithmetic on floats and never round.

## Comments

Comments (`//` and `/* */`) are not allowed anywhere. ESLint fails on them.

- Repeats the code or is stale: delete it.
- Excuses a hacky implementation: delete it and file an issue to fix it. Known ones are listed in `docs/known-limitations.md`.
- Records an important, non-obvious decision: write an ADR in `docs/adr/`.

JSDoc (`/** */`) is required on every export of `packages/*/src` and allowed only there: a description, a `@param` for each parameter, `@returns`, and `@throws` when it can throw. Do not write types in JSDoc. No commented-out code. See [ADR 0001](adr/0001-comments-policy.md).

## Code reuse

Before writing anything, check `packages/core` and existing packages. If you write it a second time, refactor it into a reusable piece.

## Dependencies

- **No new dependencies without asking.** Check the package's socket.dev risk score first.
- Runtime dependencies of published packages should stay near zero. Prefer Node built-ins (`node:crypto`, `fetch`).
- Pin vulnerable transitives with `pnpm.overrides` rather than ignoring advisories.

## Secrets and personal data

- Merchant keys and passwords stay on the server. They never appear in code, tests, fixtures, logs or commits.
- CNIC and mobile numbers are masked in logs. The SDK does not collect card numbers.
- Test data is fictional.
- Provider guides (PDFs) are never added to the repository. Docs and spec are in our own words.

## Tests

- Vitest, one root config. Tests run against source. Run them with `pnpm test`.
- Always test signing, money and payment-state logic.
- Provider logic gets spec vectors (`pnpm spec:test`) plus mock gateway tests for success, failure, cancel, timeout, tampered hash and duplicate callback.
- Each provider also needs one real sandbox run before release. This is a release check, not an automated test.
- Test types follow the same lint rules as source. No `any`, no `!`.
- Do not assert mocks, constants or copy.

## Pre-commit

Husky checks the branch name, scans staged lines for secrets, runs ESLint and Prettier on staged files, and lints the commit message. CI repeats these checks on every pull request and also runs `knip` (unused files and exports), a full secret scan and `pnpm audit`. **Do not bypass hooks with `--no-verify`.** Fix the underlying issue.

## Definition of done

- `pnpm check` passes.
- New or changed exports have JSDoc.
- Behaviour changes have tests.
- A non-obvious decision has an ADR.
- No secrets, no provider PDFs, no AI references.

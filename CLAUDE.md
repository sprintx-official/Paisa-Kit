# PaisaKit

Open-source TypeScript SDK for Pakistani wallet and bank payments (JazzCash, Easypaisa, UBL; HBL later). It runs on the merchant's own server with their own merchant accounts. It is not a hosted service and never holds money. Unofficial: no affiliation with any provider. MIT licensed.

Longer reference: `docs/conventions.md`, `docs/techstack.md`, `docs/adr/` (why decisions were made), `docs/known-limitations.md`, `CONTRIBUTING.md`.

## Scope

- **Phase 1**: JazzCash, Easypaisa, UBL; Express.js, Next.js and NestJS adapters; public docs.
- **Phase 2**: MCP server, Python SDK (FastAPI, Django, Flask), HBL. Later: WordPress and Shopify plugins.
- **Out of scope**: recurring payments, direct card entry, a separate React package, any hosted service. Do not build these.
- Stay inside the scope. If a request goes beyond it, say so and ask.

## Architecture

pnpm workspaces monorepo, ESM TypeScript.

- `spec/` — language-neutral provider fields, signing rules and test vectors (plain JSON, own words, fictional values). Not a workspace package. The Phase 2 Python SDK follows it from a top-level `python/` folder.
- `packages/core` — money, payment states, errors, safe HTTP client, redacting logger, signature helpers, shared callback handler, provider interface.
- `packages/testing` — local mock gateway and reference mock provider.
- `packages/<provider>` — one package per provider (`jazzcash`, `easypaisa`, `ubl`), built only on `core`.
- `packages/<framework>` — thin adapters (`express`, `next`, `nestjs`). No business logic.
- `apps/` — docs site and example apps.

## Development

- `pnpm install`, then `pnpm check` (lint, format check, unused code, typecheck, tests, spec examples). Run it before saying work is done.
- Tests run against source with Vitest and the mock gateway. No real provider account is needed.
- Hooks run automatically on commit. Never bypass them (`--no-verify`).
- `.claude/settings.json` enforces guardrails: no editing secret, key or PDF files, no skipping hooks, and a prompt before commit, push or dependency changes. See ADR 0009.
- Adding a provider: follow `docs/providers/adding-a-provider.md`.
- Security reports go through `SECURITY.md`, never a public issue.

## Rules

- All files: kebab-case, max 400 lines of code.
- Comments are banned (`//` and `/* */`), including tests, scripts and configs. Reasons go in an ADR in `docs/adr/`. JSDoc (`/** */`) is required on every export of `packages/*/src` (description, `@param`, `@returns`, `@throws`) and allowed only there. See ADR 0001.
- No commented-out code. No `console.log`: use the logger from `@paisakit/core`.
- No `any`, no `!` non-null assertions, no `@ts-` comments.
- No new dependencies without asking the user first. Check the package's socket.dev risk score.
- Never invent provider details (URLs, field names, signing order, response codes). If the guide or sample is missing, stop and ask. Unconfirmed details are tracked by the maintainers.
- Never copy provider PDFs, sample code or text into the repo. Write specs and docs in our own words. Never copy the insecure habits of provider samples (for example disabling certificate checks).
- Real secrets, merchant ids and CNIC or mobile numbers never appear in code, tests, logs, fixtures or commits. Use fictional values.
- Do not weaken the safety rules without asking and writing an ADR: TLS checking always on, timeout means `pending`, no automatic retry of a charge or refund, only verified payments are handed to the app, amounts are integer paisa, redaction before logging.
- Behaviour or public API changes need a changeset (`pnpm changeset`). Never edit package versions or changelogs by hand, and never publish. See docs/releasing.md.
- Behaviour changes need tests. Signing, money and payment-state logic always get tests. Provider logic gets spec vectors plus mock gateway tests.
- Shared code is promoted to `core` only when used by 3 or more packages.

## Git

- Branches: `feature/<name>` or `fix/<name>`. Never commit on `main`.
- Commits: `type: short message` or `type(scope): short message`. Types: feature, fix, docs, style, refactor, test, chore, ci, build, perf. Lowercase, at most 60 characters, no full stop.
- Pull requests are small (about 400 changed lines at most, one concern), need 1 approval from someone other than the author, and need a title that follows the commit message rules. Merge commit, squash and rebase are all allowed.
- No AI references in commit messages, PR text or code: no co-author or "generated with" lines. The hooks reject them.
- Agents stage changes and propose the commit message. The maintainer signs and makes the commit. Never commit, push or open a PR yourself unless the user explicitly tells you to.

## Asking first

Ask before: adding a dependency, changing `core` safety behaviour, changing the provider interface, changing the `spec/` format, changing hooks, lint or CI config, deleting files you did not create, or anything outside the current ticket.

# PaisaKit: Tech Stack

Live reference for what PaisaKit runs on today. Versions reflect the current `package.json` entries. Bump them here when they change in the repo.

## Architecture

- **Monorepo** — pnpm workspaces. Build order from TypeScript project references (`tsc -b`). No Turborepo for now, see [ADR 0002](adr/0002-monorepo-and-tooling.md).
- **Packages** — `packages/core`, `packages/testing`. Provider and adapter packages are added in later tickets.
- **Spec** — `spec/`, plain JSON, not a workspace package.
- **Distribution** — npm packages under the `@paisakit` scope. MIT licensed. ESM only for now.
- **Not a service** — the SDK runs on the merchant's server. There is no hosted component.

## Language and runtime

| Purpose         | Tool                           | Version                 |
| --------------- | ------------------------------ | ----------------------- |
| Language        | TypeScript (pinned to 6.0)     | 6.0                     |
| Runtime         | Node.js                        | 20+ (CI: 20, 22 and 24) |
| Package manager | pnpm                           | 10.33                   |
| Module format   | ESM (`NodeNext`)               | —                       |
| HTTP            | Global `fetch` (Node built-in) | —                       |
| Crypto          | `node:crypto`                  | —                       |
| Mock server     | `node:http`                    | —                       |

Published packages have no runtime dependencies beyond `@paisakit/core`.

## Tooling

| Purpose                | Tool                                          | Version |
| ---------------------- | --------------------------------------------- | ------- |
| Test runner            | Vitest                                        | 5.1     |
| Linting                | ESLint + typescript-eslint                    | 10 / 8  |
| JSDoc rules            | eslint-plugin-jsdoc                           | 65      |
| Comment ban            | local rule `scripts/eslint/no-comments`       | —       |
| Formatting             | Prettier                                      | 3.10    |
| Git hooks              | Husky + lint-staged                           | 9 / 17  |
| Commit messages        | commitlint                                    | 21      |
| Changelog and versions | Changesets (one shared version)               | 3       |
| Release                | GitHub Actions, tag-triggered, npm provenance | —       |
| Dead code              | knip                                          | 6       |
| Secret scan            | `scripts/check-secrets.mjs`                   | —       |
| Dependency audit       | `pnpm audit`                                  | —       |
| Agent guardrails       | `.claude/settings.json` and hooks             | —       |
| Branch names           | `scripts/check-branch.mjs`                    | —       |
| Spec runner            | `spec/runner/run.mjs` (no dependencies)       | —       |
| CI                     | GitHub Actions                                | —       |

TypeScript is pinned to 6.0 because `typescript-eslint` does not support 7 yet.

## Testing

- Vitest runs all packages from one root config and resolves `@paisakit/*` to source.
- `packages/testing` provides a local mock gateway. It can return success, failure, cancel, timeout, a tampered hash and a duplicate callback.
- The TLS test generates a throwaway certificate with `openssl`, see `docs/known-limitations.md`.
- Spec vectors in `spec/` are checked by the spec runner and by the core tests.

## Providers (Phase 1)

| Provider  | Hosted checkout | Verification      | Status check                         | Direct wallet  | Refund                               |
| --------- | --------------- | ----------------- | ------------------------------------ | -------------- | ------------------------------------ |
| JazzCash  | Yes             | Signed hash       | Yes                                  | Yes            | Yes                                  |
| Easypaisa | Yes             | Finalization call | Yes                                  | Yes            | Only if the guide has it             |
| UBL       | Yes             | Status check      | Needs the Query Transaction document | Not applicable | Needs bank approval, original amount |

Open items that block details (guides, URLs, RSA version, NDA limits) are tracked in the SRS. Do not guess them.

## Framework adapters (Phase 1)

| Framework  | Package   |
| ---------- | --------- |
| Express.js | `express` |
| Next.js    | `next`    |
| NestJS     | `nestjs`  |

All three are thin wrappers over the shared callback handler.

## Not yet on the stack

| Want                                | Likely tool                 | When                            |
| ----------------------------------- | --------------------------- | ------------------------------- |
| MCP server for coding agents        | `@modelcontextprotocol/sdk` | Phase 2                         |
| Python SDK (FastAPI, Django, Flask) | Python package in `python/` | Phase 2                         |
| HBL and more banks                  | New provider packages       | Phase 2                         |
| WordPress and Shopify plugins       | Separate plugin projects    | Future                          |
| Durable callback dedupe store       | Redis or database adapter   | Before merchants scale out      |
| Dual ESM and CommonJS build         | Build step per package      | Before the NestJS adapter ships |
| Task caching                        | Turborepo                   | If CI gets slow                 |

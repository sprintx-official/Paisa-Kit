# PaisaKit

An open-source SDK for adding Pakistani wallet and bank payments without rewriting the same
integration code for every project. It runs on **your** server with **your** merchant accounts.
It is not a hosted payment service and never holds money.

> **Unofficial.** PaisaKit is an independent project. JazzCash, Easypaisa, UBL, HBL and other
> names belong to their owners and are used only to say which services the SDK talks to. This
> project is not affiliated with, endorsed by or supported by any of them.

Status: **Phase 1 foundation in progress.** Provider modules and framework adapters are not
published yet.

## Layout

```
spec/            language-neutral provider fields, signing rules and test examples
packages/
  core/          money, payment states, errors, safe HTTP, redacting logger, signatures, callback handler
  testing/       local mock payment gateway (and a reference mock provider)
  easypaisa/     Easypaisa wallet payment and status check
  ubl/           UBL hosted card checkout
  express/ next/ nestjs/   framework adapters
docs/adr/        decision records: why things are the way they are
docs/known-limitations.md   shortcuts we plan to fix
docs/scope.md    what PaisaKit covers and what it does not
apps/            example apps for each adapter, and the docs site
```

Planned next: the `jazzcash` provider package.

## Develop

Requires Node 20+ and pnpm. The docs site needs Node 22.15+: run `pnpm --filter paisakit-docs dev` and open
http://localhost:3001.

```
pnpm install
pnpm check        # lint, format check, unused code, typecheck, tests (against the mock gateway) and spec examples
```

By taking part you agree to the [Code of Conduct](CODE_OF_CONDUCT.md). See [CONTRIBUTING.md](CONTRIBUTING.md) for branch names, commit message rules and code style.

| Command          | What it does                                            |
| ---------------- | ------------------------------------------------------- |
| `pnpm build`     | Compile all packages to `dist/`                         |
| `pnpm typecheck` | Type-check sources and tests                            |
| `pnpm test`      | Run the automated tests. Needs no real provider account |
| `pnpm spec:test` | Run the examples in `spec/`                             |
| `pnpm lint`      | Run ESLint (max 400 lines of code per file)             |
| `pnpm format`    | Format everything with Prettier                         |

The TLS test generates a throwaway certificate with `openssl` at test time, so `openssl` must be on PATH.

## Safety rules (enforced in `@paisakit/core`)

- An order is marked paid only after the server has confirmed the payment.
- Certificate checking is always on and cannot be turned off.
- An unknown result (timeout) is `pending`. Charges and refunds are never retried automatically.
- Keys, passwords, CNIC and mobile numbers never appear in logs.
- Amounts are integers in paisa. Nothing is rounded.

## Repository rules

- No secrets and no provider PDFs in the repository (`.gitignore` blocks `*.pdf`, `.env*`, key files).
- Docs and spec are written in our own words.

## License

MIT. See [LICENSE](LICENSE).

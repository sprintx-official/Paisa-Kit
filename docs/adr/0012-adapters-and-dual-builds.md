# 0012. Adapters and dual ESM and CommonJS builds

Status: accepted. Replaces the "ESM only" point of [0002](0002-monorepo-and-tooling.md).

## Context

NestJS 11 projects are usually CommonJS, while NestJS 12 and newer tooling use ESM. All adapters
need the same way of sending a customer to the payment page.

## Decision

- Every package ships ESM and CommonJS. `tsc` builds both, with no extra bundler. The CommonJS
  output sits in `dist/cjs` with its own `package.json`.
- A program can load both copies of `core`, so `PaisaKitError` is recognised by a shared symbol
  and not by `instanceof`.
- `checkoutResponse` in `core` renders the payment redirect. The adapters only translate requests
  and responses.
- Adapters import their framework for types only where possible. The framework is a peer
  dependency.
- The Express adapter reads the body itself. If a parser already ran, it rebuilds the text, which
  is not byte for byte the original. A provider that signs the raw body needs the route registered
  before the parsers.
- The NestJS adapter supports the Express platform, not Fastify.
- Next.js support is for App Router route handlers, not the Pages Router.

## Consequences

- `pnpm check:builds` loads every package both ways, so a broken CommonJS build fails CI.
- Mixing ESM and CommonJS copies gives two `Money` types to the TypeScript compiler.

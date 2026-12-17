# 0002. pnpm workspaces, Vitest, TypeScript pinned to 6.0

Status: accepted

## Context

The SRS asks for a TypeScript monorepo with one core, one package per provider and thin framework
adapters, delivered in two weeks. The repository is small, and the whole test suite runs in
about two seconds.

## Decision

- pnpm workspaces manage packages. Local packages depend on each other with `workspace:*`.
- Build order comes from TypeScript project references and `tsc -b`.
- Turborepo is not used. Caching and task graphs would save almost nothing at this size and add
  configuration. It can be added later without changing any package.
- Vitest runs all tests from one root config. Imports of `@paisakit/*` are aliased to the source
  files, so tests do not need a build first.
- TypeScript is pinned to 6.0. `typescript-eslint` does not support TypeScript 7 yet. Move to 7
  once `typescript-eslint` supports it.
- Packages are ESM only for now. NestJS projects are often CommonJS, so a dual build must be
  decided before the NestJS adapter ships.
- `spec/` is a plain folder, not a workspace package, so any language can use it. The Phase 2
  Python SDK is planned as a top-level `python/` folder with its own tooling and release.

## Consequences

- One command builds, tests and lints everything.
- Lint, format and tests run over the whole repository each time, which is fine for now.
- Every new package needs a line in the root `tsconfig.json` references.

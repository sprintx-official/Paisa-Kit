# 0010. Release and versioning

Status: accepted

## Context

PaisaKit publishes several npm packages: `core`, one package per provider, and the framework
adapters. A merchant installs `core` plus a provider plus an adapter, and these must work together.
Releases must be safe, because a bad release goes into payment code.

## Decision

- Semantic versioning, staying on `0.x` until the public API settles.
- All `@paisakit/*` packages share one version (the Changesets `fixed` group). A merchant can tell
  that packages with the same number fit together, at the cost of bumping packages that did not change.
- Changesets writes the changelog and bumps versions. Each pull request that changes behaviour adds a
  small note file. This adds one dev dependency.
- A release is a version tag (`v0.1.0`) pushed by a maintainer. The Release workflow:
  - checks that the tag matches the version of every published package,
  - re-runs lint, format, `knip`, the secret scan, the audit, typecheck, tests and spec examples,
  - builds and publishes with npm provenance.
- Nobody publishes from a laptop. The npm token is a repository secret.
- Changesets are not enforced by CI for now, because test-only and docs-only changes would need
  empty ones. The pull request checklist asks for them instead.

## Consequences

- Releases are repeatable and traceable to a commit and a workflow run.
- Provenance and the release workflow need the GitHub repository URL in each `package.json`.
- A single version means one package's fix bumps all of them. If the packages start to move at
  different speeds, switch to independent versions with a new ADR.

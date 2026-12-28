# Architecture decision records

An ADR records one important, non-obvious decision: what we chose, why, and what it costs us.
Code comments are not allowed in this repository (see [0001](0001-comments-policy.md)), so a
reason that cannot be read from the code lives here.

Write a new ADR when you make a decision a future reader would otherwise have to guess.
Do not edit an accepted ADR to change its meaning. Add a new one that supersedes it.

## Template

```
# NNNN. Title

Status: accepted | superseded by NNNN

## Context

What forced the decision.

## Decision

What we chose.

## Consequences

What gets easier, what gets harder, and what is left open.
```

## Index

| ADR                                                    | Decision                                          |
| ------------------------------------------------------ | ------------------------------------------------- |
| [0001](0001-comments-policy.md)                        | No code comments, JSDoc only on the public API    |
| [0002](0002-monorepo-and-tooling.md)                   | pnpm workspaces, Vitest, TypeScript pinned to 6.0 |
| [0003](0003-money-as-integer-minor-units.md)           | Money is an integer count of paisa                |
| [0004](0004-safe-http-client.md)                       | Safe HTTP client rules                            |
| [0005](0005-verified-payments-and-callback-handler.md) | Only verified payments, one shared callback path  |
| [0006](0006-log-redaction.md)                          | Redaction happens before anything is logged       |
| [0007](0007-spec-folder-and-mock-gateway.md)           | Language-neutral spec and a local mock gateway    |
| [0008](0008-git-workflow-enforcement.md)               | Branch and commit rules enforced by hooks and CI  |
| [0009](0009-agent-guardrails-and-secret-scanning.md)   | Agent guardrails and secret scanning              |
| [0010](0010-release-and-versioning.md)                 | Release and versioning                            |
| [0011](0011-ubl-return-and-finalization.md)            | UBL: signed return URL and finalization           |
| [0012](0012-adapters-and-dual-builds.md)               | Adapters and dual ESM and CommonJS builds         |
| [0013](0013-docs-site.md)                              | Docs site with Fumadocs, built on Node 22+        |
| [0014](0014-easypaisa-signing-and-confirmation.md)     | Easypaisa: signed messages and status check       |
| [0015](0015-staged-npm-releases.md)                    | Releases are staged on npm and approved by hand   |

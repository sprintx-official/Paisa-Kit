# 0015. Staged npm releases

Status: accepted

## Context

[ADR 0010](0010-release-and-versioning.md) has the Release workflow publish straight to npm with a
token. npm is removing direct publishing with granular access tokens in January 2027. It offers two
routes from CI: staged publishing, where a person approves each version, and trusted publishing,
which uses no token but is configured in the settings of a package.

## Decision

- The Release workflow stages every package with `npm stage publish`. A maintainer approves each one
  with two-factor authentication. This replaces the publishing step of ADR 0010. Versioning and tag
  checks do not change.
- `pnpm pack` builds the tarballs, because it turns `workspace:*` dependencies into real versions,
  and `npm` stages those tarballs.
- The workflow installs a pinned `npm` 11 release, because the one shipped with Node 22 cannot
  stage.
- Trusted publishing is left for after the first release.

## Consequences

- A stolen token cannot release anything by itself.
- A release needs a maintainer after the workflow finishes, and packages can be approved one by one,
  so a release can be left half done. The order in [releasing](../releasing.md) limits this.
- The pinned `npm` version is upgraded by hand.
- Staging and provenance from a tarball can only be proven by the first real release.

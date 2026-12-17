# Releasing

How versions, changelogs and npm releases work. The reasoning is in [ADR 0010](adr/0010-release-and-versioning.md).

## Versioning

- Semantic versioning. We stay on `0.x` until the public API settles. In `0.x`, a minor release may contain breaking changes, and the changelog says so.
- All `@paisakit/*` packages share one version. `@paisakit/jazzcash@0.2.0` always matches `@paisakit/core@0.2.0`.

## Adding a changeset (every contributor)

A pull request that changes behaviour or a public API adds a changeset, a small note file in `.changeset/`.

```
pnpm changeset
```

Pick the packages, the bump type (`patch` for a fix, `minor` for a feature or, in `0.x`, a breaking change) and write one sentence for the changelog. Commit the generated file with your change. Changes that do not touch published behaviour (docs, tests, tooling) do not need one.

## Cutting a release (maintainers)

1. Make sure `main` is green and every change since the last release has a changeset.
2. On a branch named `feature/release-<version>`, run `pnpm version-packages`. It bumps every package version, writes each `CHANGELOG.md` and removes the used changesets.
3. Open a pull request, get the 1 approval and merge it.
4. Tag the merge commit on `main` and push the tag:

   ```
   git tag v0.1.0
   git push origin v0.1.0
   ```

5. The Release workflow runs. It checks that the tag matches the package versions (`pnpm check:release-tag v0.1.0`), re-runs every check, builds and publishes all packages with npm provenance. Nobody publishes from a laptop.
6. Create a GitHub release from the tag with the changelog text.

If the workflow fails before publishing, fix the cause, delete the tag and push it again. If some packages were already published, bump to the next patch version instead of reusing a version number.

## One-time setup (admin)

- Create the `@paisakit` scope or organization on npm and make it owned by the team.
- Create an npm automation token with publish rights for the scope and store it as the repository secret `NPM_TOKEN`.
- Add the `repository` field (the GitHub URL) to each published `package.json`. Provenance needs it and publishing fails without it.
- Protect the `v*` tags so only maintainers can create them.
- Add a `README.md` to each published package, so the npm page has content.

## Before the first release

- Provider packages need one real sandbox run per supported feature.
- The public docs, license and security contact must be published.
- Permission to publish integration details must be confirmed.

# 0008. Branch and commit rules enforced by hooks and CI

Status: accepted

## Context

The team wants one consistent history, no direct commits to `main`, and no references to AI tools
in commit messages.

## Decision

- Branches are named `feature/<name>` or `fix/<name>`. Commits on `main` or `master` are refused.
- Commit messages are `type: message` or `type(scope): message`. Allowed types are `feature`,
  `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `build` and `perf`. The first line is
  lowercase, at most 60 characters and has no full stop. Messages that mention AI tools are rejected.
- Husky runs the branch check and lint-staged before each commit and commitlint on each message.
- CI repeats the branch and message checks on every pull request, so skipping a local hook does
  not get past review.
- The branch check reads the branch with `git symbolic-ref`, because `rev-parse` fails in a
  repository with no commits yet. A detached HEAD (rebase, cherry-pick) is not checked.

## Consequences

- Someone who bypasses the hooks is still caught by CI.
- The 60 character limit is a single number in `commitlint.config.js` if it needs to change.

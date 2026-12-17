# Repository settings

Settings a repository admin applies on GitHub so the rules in `CONTRIBUTING.md` cannot be skipped. GitHub settings live outside the code, so this page is the record of what they should be.

## Branch protection for `main`

- Require a pull request before merging.
- Require 1 approval. The author cannot approve their own pull request.
- Dismiss stale approvals when new commits are pushed.
- Require conversations to be resolved.
- Require status checks to pass, and require the branch to be up to date: the `test` jobs (Node 20 and 22) and `conventions`.
- Require signed commits.
- Block force pushes and deletion of `main`.
- Do not allow admins to bypass these rules.

## Merging

- Merge commits are allowed. Squash and rebase merging are off for now. This is a temporary choice until the maintainers decide, and a decision to change it should be recorded in an ADR.
- Automatically delete head branches after merge.
- If squash merging is adopted later, add a CI check that the pull request title follows the commit message format, because a squash commit takes its message from the title.

## Security

- Enable private vulnerability reporting (Settings, Code security). `SECURITY.md` points reporters to it.
- Enable Dependabot alerts and security updates.
- Enable secret scanning and push protection.

## Releases

- Store the npm automation token as the repository secret `NPM_TOKEN`.
- Protect `v*` tags so only maintainers can create them.
- Full steps are in [releasing.md](releasing.md).

## Labels

Create these labels so the issue templates can apply them: `bug`, `enhancement`, `provider`, `adapter`, `docs`, `good first issue` and `help wanted`. Keep the list short.

## Review ownership

- When a `CODEOWNERS` file exists, request review from code owners automatically.
- Do not require code owner approval in addition to the 1 approval until the team is big enough for it.

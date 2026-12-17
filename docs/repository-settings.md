# Repository settings

What GitHub enforces for this repository, and what a repository admin still needs to set up. GitHub settings live outside the code, so this page is the record of what they should be.

## Already enforced by the organization

Four organization rulesets apply to this repository. Do not repeat them at repository level.

- **PR Merge** on `main`: a pull request is required with 1 approval from someone other than the author, stale approvals are dismissed on new commits, conversations must be resolved, and force pushes, deletions and direct updates are blocked.
- **Require signed commits.**
- **Required security scan:** the organization workflow `Security Check` must pass on pull requests.
- **Branch Protection - All Repos.**

Merge, squash and rebase merging are all allowed. We keep all three.

## Default branch

The default branch must be `main`. Set it under Settings, General, Default branch. Pull requests, CODEOWNERS and the organization rules all depend on it. When the repository was created the first pushed branch became the default, so check this once.

## Repository ruleset: required checks

The organization rules do not require our own CI checks. Add a repository ruleset that does:

1. Settings, Rules, Rulesets, New ruleset, New branch ruleset.
2. Name: `Required checks`. Enforcement status: Active.
3. Bypass list: empty.
4. Target branches: add a target, include by pattern, `main`.
5. Branch rules: turn on only these.
   - Require status checks to pass.
   - Inside it, turn on "Require branches to be up to date before merging".
6. Add these checks (type the name and pick the GitHub Actions entry):
   - `test (20)`
   - `test (22)`
   - `test (24)`
   - `conventions`
   - `pr-title`
7. Create the ruleset.

A check can only be added after it has run once in this repository. `test (...)` ran on the first push to `main`. `conventions` and `pr-title` only run on pull requests, so add them after the first pull request. Leave signed commits, approvals and force-push rules out, because the organization already has them.

## Merging

- Merge commit, squash and rebase are all allowed.
- Every pull request title must follow the commit message format. The `pr-title` check enforces it, because squash merging takes the commit message from the title.
- With merge commit or rebase, every commit on the branch lands on `main`, so each must follow the commit rules. The `conventions` check verifies them.
- Turn on "Automatically delete head branches" (Settings, General, Pull Requests).

## Security

- Enable private vulnerability reporting (Settings, Code security). `SECURITY.md` points reporters to it.
- Enable Dependabot alerts and security updates.
- Enable secret scanning and push protection.
- Settings, Actions, General: require approval for first-time contributors, and keep the default workflow permissions on read.

## Access and review ownership

- Everyone in `.github/CODEOWNERS` needs write access, otherwise GitHub ignores the name. The file shows a warning for unknown owners.
- CODEOWNERS only requests reviews. The approval rule comes from the organization. Do not require code owner approval in addition until the team is big enough for it.

## Releases

- Store the npm automation token as the repository secret `NPM_TOKEN`.
- Protect `v*` tags so only maintainers can create them.
- Full steps are in [releasing.md](releasing.md).

## Labels

Create these labels so the issue templates can apply them: `bug`, `enhancement`, `provider`, `adapter`, `docs`, `good first issue` and `help wanted`. Keep the list short.

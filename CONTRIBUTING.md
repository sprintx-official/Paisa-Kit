# Contributing

## Setup

```
pnpm install     # also installs the git hooks
pnpm check       # lint, format check, typecheck, tests and spec examples
```

## Branches

You cannot commit directly to `main`. Work on a branch named:

- `feature/<short-name>` for new work
- `fix/<short-name>` for bug fixes

Use lowercase letters, digits, `.`, `_`, `-` and `/`. Examples: `feature/jazzcash-checkout`, `fix/timeout-pending`.

## Commit messages

Format: `type: short message` or `type(scope): short message`

- Allowed types: `feature`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `build`, `perf`
- The whole first line is lowercase, at most 60 characters, with no full stop at the end
- Body lines (optional) are at most 100 characters
- No references to AI tools or agents, in the message or its footer

Examples:

```
feature(core): add money type
fix: return pending on timeout
docs: explain spec format
```

## Hooks

- `pre-commit` checks the branch name, then runs ESLint and Prettier on staged files
- `commit-msg` checks the commit message

CI runs the same checks on every pull request, so skipping a hook locally does not get past review.

## Comments and documentation

Code comments are not allowed (`//` and `/* */`), in source, tests, scripts and configs. ESLint fails on them. See [ADR 0001](docs/adr/0001-comments-policy.md).

- A comment that repeats the code or is out of date: delete it.
- A comment that excuses a hacky implementation: delete it and file an issue to fix the implementation.
- A comment that records an important, non-obvious decision: write an ADR in `docs/adr` instead.

JSDoc (`/** */`) is required on everything exported from `packages/*/src` (functions, classes, methods, interfaces, type aliases) and is allowed only there. Write what a caller needs: a description, a `@param` for each parameter, `@returns`, and `@throws` when it can throw. Do not write types in JSDoc, TypeScript already has them.

## Pull requests

Fill in the checklist in the pull request template. Provider changes need sandbox evidence. Adding a provider: follow [docs/providers/adding-a-provider.md](docs/providers/adding-a-provider.md). Security problems go through [SECURITY.md](SECURITY.md), never a public issue.

## Code style

- Prettier formats everything. Run `pnpm format` to fix files.
- ESLint rules live in `eslint.config.js`. Each file may hold at most 400 lines of code
  (blank lines and comments are not counted). Split a file before it gets that big.
- Never commit secrets or provider PDFs.

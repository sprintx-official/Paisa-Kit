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

## Code style

- Prettier formats everything. Run `pnpm format` to fix files.
- ESLint rules live in `eslint.config.js`. Each file may hold at most 400 lines of code
  (blank lines and comments are not counted). Split a file before it gets that big.
- Never commit secrets or provider PDFs.

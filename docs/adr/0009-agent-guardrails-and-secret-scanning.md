# 0009. Guardrails for agents and secret scanning

Status: accepted

## Context

AI coding agents work in this repository. Rules written in `CLAUDE.md` are advice, and agents
follow them most of the time, not every time. The SRS also requires that no secrets and no
provider PDFs are in the repository.

## Decision

- Enforcement is in tools, not only in text:
  - `.claude/settings.json` denies commands that skip hooks or signing, `rm -rf`, and reading
    `.env` and key files. It asks before `git commit`, `git push` and dependency changes.
  - A pre-tool hook (`scripts/agent-hooks/block-unsafe.mjs`) blocks edits to secret and key files
    and to PDFs, and blocks force pushes and commands that skip hooks.
  - A post-edit hook (`scripts/agent-hooks/format-and-lint.mjs`) formats and lints each edited file
    inside the project, so mistakes show up immediately.
- Agents stage changes and propose commit messages. The maintainer makes the signed commit.
- `scripts/check-secrets.mjs` runs before every commit on staged lines, and in CI on every tracked
  file. It blocks `.env`, key and PDF files and well-known token and private key formats. It has
  no dependencies. Generic "password =" patterns are not scanned, because test fixtures use
  fictional secrets and the noise would teach people to ignore it.
- `knip` finds unused files and exports in CI, and `pnpm audit` fails CI on high severity
  advisories. Neither runs in the pre-commit hook, to keep commits fast.
- Agent rules live in `CLAUDE.md`, with `AGENTS.md` pointing to it.

## Consequences

- A rule that matters is enforced by a hook or CI, and `CLAUDE.md` explains it.
- The secret scan misses secrets in unknown formats. Review stays necessary.
- Contributors who use other agents are covered by the git hooks and CI even without the
  `.claude` settings.

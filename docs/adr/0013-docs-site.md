# 0013. Docs site with Fumadocs, built on Node 22 and newer

Status: accepted

## Context

Developers need public documentation for the SDK. It has to be searchable, readable by AI tools
as plain Markdown, and hostable without a server.

## Decision

- The site lives in `apps/docs`. It is a private app and is never published to npm.
- It uses Next.js with a static export, and Fumadocs for the layout, search and MDX.
- Fumadocs MDX needs Node 22.15 or newer. CI therefore skips the docs build on Node 20 and still
  builds every other app there, because the published packages support Node 20.

## Consequences

- The output is plain files, so the choice of host is still open.
- Working on the docs needs Node 22.15 or newer. Working on the packages does not.
- A change that breaks the docs build only on Node 20 is not caught, which does not matter for a
  static site.

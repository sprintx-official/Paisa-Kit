## What and why

## Checklist

- [ ] Branch is `feature/*` or `fix/*` and commits follow the message rules
- [ ] `pnpm check` passes
- [ ] New or changed exports have JSDoc (description, `@param`, `@returns`, `@throws`)
- [ ] Behaviour changes have tests
- [ ] Changes to published behaviour or public API have a changeset (`pnpm changeset`)
- [ ] A non-obvious decision has an ADR in `docs/adr`
- [ ] No comments, no `any`, no `!`
- [ ] No secrets, real merchant data, CNIC or mobile numbers, and no provider PDFs
- [ ] No new dependency, or it was agreed first and its socket.dev score checked
- [ ] Safety rules unchanged (TLS, `pending` on timeout, no automatic retry, verified payments only, integer paisa, redaction), or an ADR explains the change
- [ ] Docs, `docs/techstack.md` and `docs/known-limitations.md` updated if needed
- [ ] No references to AI tools in commits or this description

## Sandbox evidence

For provider changes: which features were run in the provider's sandbox. Do not paste real secrets.

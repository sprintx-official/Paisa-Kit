# Adding a provider

A checklist for every provider package (`jazzcash`, `easypaisa`, `ubl`, later `hbl`). Follow the order. Do not guess provider details: if the guide or a sample is missing, stop and ask.

## 0. Before you start

- Check the open items in the SRS and `docs/known-limitations.md`. Missing guides, URLs, signing versions and sharing limits block the details that depend on them.
- Confirm you may publish the integration details (NDA or sharing limits).
- Provider PDFs stay outside the repository. Write everything in our own words.
- Never copy sample code from a provider guide. Never copy insecure habits, such as turning off certificate checks.

## 1. Spec first

- [ ] `spec/providers/<id>/provider.json`: environments, amount format, fields and signing rules.
- [ ] `spec/providers/<id>/vectors/signature.json`: at least one success and one empty-field case. Use fictional merchant ids and secrets.
- [ ] `spec/providers/<id>/vectors/amount.json`: the provider's amount format and rejected values.
- [ ] `pnpm spec:test` passes. Format reference: `spec/README.md`.

## 2. Package

- [ ] `packages/<id>/` with `package.json`, `tsconfig.json` (references `../core`) and a line in the root `tsconfig.json` references.
- [ ] Depends only on `@paisakit/core`. No other runtime dependency without asking.
- [ ] One exported factory that returns a `PaymentProvider`, with a validated config. `environment` defaults to sandbox.
- [ ] Files are kebab-case and at most 400 lines of code.

## 3. Behaviour

- [ ] Hosted checkout: `createCheckout` returns a `RedirectInstruction`.
- [ ] `verifyCallback` returns a `VerifiedPayment` only after the provider's own verification method. A bad signature throws `SIGNATURE_INVALID`.
- [ ] Status check, direct wallet payment and refund only where the provider supports them. Set `capabilities` honestly and leave the rest undefined.
- [ ] Charges and refunds are sent once. A timeout becomes `pending`. No automatic retry.
- [ ] Amounts go through `Money`. Signatures use `hmac`, `hash` and `safeEqual`.
- [ ] Keys and passwords never reach logs, errors or thrown details.

## 4. Tests

- [ ] Unit tests for signing and payment-state mapping, driven by the spec vectors.
- [ ] Mock gateway tests for success, failure, cancel, timeout, tampered hash and duplicate callback.
- [ ] Tests follow the same lint rules as source. No `any`, no `!`.

## 5. Docs

- [ ] JSDoc on every export: description, `@param`, `@returns`, `@throws`.
- [ ] A decision you had to make that is not obvious from the code gets an ADR.
- [ ] Setup guide and examples are written in our own words.

## 6. Before release

- [ ] `pnpm check` passes.
- [ ] One real sandbox run per supported feature, recorded in the pull request. No real secrets in the record.
- [ ] Update `docs/techstack.md` and `docs/known-limitations.md` if anything changed.

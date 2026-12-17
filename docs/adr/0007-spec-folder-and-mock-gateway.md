# 0007. Language-neutral spec and a local mock gateway

Status: accepted

## Context

The Phase 2 Python SDK must behave like the TypeScript one, and CI must test payments on every
pull request without real provider sandboxes.

## Decision

- `spec/` holds each provider's fields, signing rules and test vectors as plain JSON, written in
  our own words, with fictional values. The format is documented in `spec/README.md`.
- The reference runner has no dependencies, so another language can port its few functions and
  pass the same files. The TypeScript tests also check `Money` and the signature helpers against
  the same vectors.
- "Sorted" fields are ordered by the byte value of the field name.
- The first provider in the spec is a fictional `example` provider, because real provider
  details are added provider by provider once they are confirmed.
- `@paisakit/testing` provides a local fake provider server that follows the `example` provider.
  It can return success, failure, cancel, timeout, a tampered hash and a duplicate callback.
- A timeout scenario never answers, so the client's own timeout is what fires.
- A reference mock provider built only on `@paisakit/core` shows how a real module follows the
  core rules and lets the callback handler be tested end to end.

## Consequences

- Real providers are added by writing a `provider.json` and vectors first.
- The mock gateway proves the SDK's rules, not a provider's real behaviour. Each provider still
  needs one real sandbox run before release, as the SRS requires.

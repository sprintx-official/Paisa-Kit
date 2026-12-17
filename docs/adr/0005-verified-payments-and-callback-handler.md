# 0005. Only verified payments, one shared callback path

Status: accepted

## Context

The SRS says an order is marked paid only after the server has confirmed the payment. Express,
Next.js and NestJS adapters must behave identically, and providers retry callbacks.

## Decision

- `VerifiedPayment` is the only type the application is handed. A provider module returns it only
  after its own verification method (signed hash, finalization call or status check).
- `verifyCallback` throws `SIGNATURE_INVALID` for a bad signature. The shared handler answers 400
  and never calls the application.
- The handler also refuses a result that is not marked verified, as a second line of defence
  against a provider module that forgets the rule.
- An unknown outcome is status `pending`. The application should treat only `paid` as paid.
- Payment states are `created`, `pending`, `paid`, `failed`, `cancelled` and `refunded`. Moving to
  the same state is allowed so repeated events are harmless. Partial refunds are not modelled yet.
- A repeated event is handed to the application once. The duplicate key is provider, order id,
  provider transaction id and status, so a later change such as pending to paid still gets through.
- If the application handler throws, the key is released and the handler answers 500, so the
  provider can deliver the event again.
- Adapters only translate their request into `CallbackInput` and the result into a response.
  Nothing from the request body is logged.

## Consequences

- The built-in duplicate store is in memory and covers one process. Several servers need a shared
  store passed in through `CallbackDedupeStore`.
- Application code can rely on a single, small contract whatever the provider.

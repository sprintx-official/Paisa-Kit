# 0014. Easypaisa: signed messages and status confirmation

Status: accepted

## Context

Easypaisa signs requests and replies with RSA over JSON text. Its wallet payment guide does not
say whether a success reply means money was taken, shows one status value only, and prints the
status reply in a different shape from the payment reply. There is no sandbox account yet.

## Decision

- Only a signed status reply saying `PAID` marks a payment paid. A success reply to the wallet
  request stays `pending`.
- An unsigned reply is never read as paid or failed. It stays `pending`. A signature that does not
  match is an error.
- A refusal of the credentials, store or signature setup is raised as an error even when unsigned,
  because it cannot mark an order paid.
- A request is signed over exactly the text that is sent. A reply is checked against the text
  received, not against a re-serialised object, with the fields under `response` or at the top
  level.
- The signature is Base64 encoded once, as the request samples show.
- The wallet request does not run the status check by itself. The application calls `getStatus`.
- The RSA code stays in the Easypaisa package until three packages need it. The spec format gains
  an RSA rule whose examples hold the text to sign and no key.

## Consequences

- A wrong guess about a reply leaves an order `pending`, never wrongly paid.
- Every wallet payment needs at least one status check, and the application must compare the
  amount with its order.
- The encoding, the reply shape and the other status values must be confirmed in the sandbox. See
  [known limitations](../known-limitations.md).

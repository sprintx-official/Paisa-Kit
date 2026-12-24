# 0011. UBL: signed return URL and finalization

Status: accepted

## Context

UBL sends the customer's own browser back to the merchant with a transaction id and no signature.
The finalization call reports the order id only when the payment succeeded. The single-transaction
status query is described in a separate document that we do not have.

## Decision

- PaisaKit puts the order id and amount on the return URL and signs them with HMAC-SHA256, keyed
  with the API password. An edited URL is rejected before any call to the bank.
- A payment is `paid` only when finalization answers `0` and both the order id and the amount it
  reports match. A mismatch is rejected.
- No answer, a server error or an unreadable reply is `pending`. So are the codes that mean the
  result is not yet known (58, 62, 118, 199, 210, 999), and codes that point to success without
  being `0` (000, 200, 121). A code meaning the customer cancelled
  (112 from the guide, 6824 seen in the sandbox) is `cancelled`. Other codes are `failed`.
- Each call is sent once.
- Status check is not offered, and is not built on the list query: its rows do not say whether a
  payment was approved. Refunds are full amount only and off until the merchant enables them.
- Production has no default gateway URL, because we cannot confirm it for every merchant.
- The callback handler gets an optional `redirectTo`, because the reply is seen by the customer.

## Consequences

- No storage is needed to know which order a return belongs to.
- Changing the API password invalidates return URLs of payments already in progress.
- Finalization runs again if the customer reloads the return page. In one sandbox test, an
  immediate second call for a paid order also answered `0`. A later reload is not tested, so
  applications must still not move a `paid` order back to another state.
- A `pending` payment has to be checked by hand in the bank's merchant portal.

# 0004. Safe HTTP client rules

Status: accepted

## Context

The SRS requires certificate checking to be always on (HBL's PHP sample turns it off in live mode
and must not be copied), an unknown result to be "pending", and no automatic repeat of a charge or
refund.

## Decision

- There is no option to turn off certificate checking. Unknown constructor options are rejected,
  and every HTTPS request fails while `NODE_TLS_REJECT_UNAUTHORIZED=0` is set in the process.
- Plain HTTP is allowed only to loopback addresses and only in sandbox, so the mock gateway can
  run locally. Production always requires HTTPS.
- Every request has a timeout, and the timeout covers connecting, the response headers and
  reading the body.
- A timeout, or a connection failure after which the provider may have acted, is returned as
  `{ outcome: "pending" }`, never thrown. Certificate failures are thrown as `TLS_ERROR` because
  the request was never sent.
- The client never retries. Redirects are not followed, so a request body is never replayed to
  another address. A 5xx response is returned as it is.
- The TLS test generates a throwaway certificate with `openssl` at test time, so no private key
  is stored in the repository. If `openssl` is missing the test fails instead of being skipped,
  so the guarantee cannot silently disappear.
- Provider modules make one attempt per charge or refund and map `pending` to a pending payment.

## Consequences

- Callers must handle `pending` and settle it with a status check or a later callback.
- Running the tests needs `openssl` on the machine.
- Anyone who needs a custom certificate authority must use `NODE_EXTRA_CA_CERTS`, not a client option.

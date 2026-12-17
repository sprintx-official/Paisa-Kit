# 0006. Redaction happens before anything is logged

Status: accepted

## Context

The SRS requires merchant keys and passwords to stay out of logs, and CNIC and mobile numbers to
be masked.

## Decision

- Redaction is part of the logger. A custom sink only ever receives entries that are already
  redacted, so a faulty sink cannot leak.
- Two layers:
  - By field name: names that look like a key, password, token, salt, hash, signature,
    authorization, credential, cookie or session are replaced entirely. Mobile, phone, msisdn and
    CNIC fields are masked.
  - By value: CNIC numbers, Pakistani mobile numbers, `name=value` secrets and bearer tokens are
    found inside free text such as error messages and URLs.
- Masking keeps only the last four digits.
- The key pattern is deliberately broad. Hiding a harmless field is better than leaking a secret.
- Objects with their own `toJSON` (for example `Money`) are redacted through it. Errors are
  reduced to name, message, stack and code, and `PaisaKitError.toJSON` leaves out its `cause`.
- The HTTP client logs the method, origin, path, status and duration only, never bodies or queries.

## Consequences

- Some harmless fields appear as `[REDACTED]` in logs.
- New providers get redaction for free, but should still never pass secrets as message text.

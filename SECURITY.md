# Security policy

PaisaKit handles payment results for merchants, so security reports are taken seriously.

## Reporting a vulnerability

Do not open a public issue. Report it privately using GitHub's "Report a vulnerability" button on the repository's Security tab. Include what you found, how to reproduce it, and which version is affected.

We will confirm receipt, work on a fix, and credit you in the release notes unless you prefer not to be named.

## What counts

- A way to mark an order paid without a confirmed payment, for example a signature check that can be bypassed.
- Certificate checking that can be turned off or skipped.
- Secrets, keys, passwords, CNIC or mobile numbers appearing in logs, errors or responses.
- A charge or refund that can be repeated automatically.
- Anything that sends merchant data to a party other than the provider.

## Supported versions

Only the latest release receives security fixes.

## For contributors

- Never commit secrets, real merchant ids or provider documents. A pre-commit check and CI both scan for them.
- If you committed a real secret by accident, tell a maintainer at once and rotate the secret. Removing it from a later commit does not make it safe.
- PaisaKit is unofficial and not affiliated with any provider. Report provider-side problems to the provider.

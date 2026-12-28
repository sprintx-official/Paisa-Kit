# @paisakit/core

## 0.1.0

### Minor Changes

- c61626a: Results now carry the bank's description and approval code, refunds report the response code, and checkout returns the transaction id. A payment the customer cancelled is reported as `cancelled`.
- df7c7b1: Foundation: money, payment states, errors, safe HTTP client, redacting logger, signature helpers, shared callback handler and the local mock gateway.
- 2a07557: Adapters for Express, Next.js App Router and NestJS, a `checkoutResponse` helper that sends the customer to the payment page, and CommonJS builds for every package.
- f2cb5f7: The callback handler accepts an optional `redirectTo`, for providers that send the customer's browser back to the callback URL.
- b2461b8: Adds the Easypaisa package with wallet payment and status check, a mock Easypaisa gateway, and an optional `email` on the wallet payment input.

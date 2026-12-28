# @paisakit/ubl

Unofficial PaisaKit provider for UBL hosted card checkout. Not affiliated with or endorsed by UBL. It runs on your server with your own merchant account.

| Feature                      | Supported                        |
| ---------------------------- | -------------------------------- |
| Hosted card checkout         | Yes                              |
| Verification by finalization | Yes                              |
| Refund                       | Full amount only, off by default |
| Status check                 | No                               |

## Setup

### 1. Get your details from the bank

You need a customer id, an API user name and an API password. For production you also need the gateway URL, and possibly a store and terminal name. Ask the bank to enable refunds if you want them.

### 2. Keep them on the server

Read them from environment variables or a secret store. Never put them in code or send them to the browser.

### 3. Create the provider

```ts
import { createUblProvider } from "@paisakit/ubl";

const ubl = createUblProvider({
  customer: process.env.UBL_CUSTOMER ?? "",
  userName: process.env.UBL_USERNAME ?? "",
  password: process.env.UBL_PASSWORD ?? "",
});
```

### 4. Start a payment

```ts
import { Money } from "@paisakit/core";

const checkout = await ubl.createCheckout({
  orderId: "ORD-1001",
  amount: Money.fromMajor("500.00"),
  returnUrl: "https://shop.example/payments/ubl/return",
});
```

Save `checkout.providerTransactionId` with your order. Then send the customer's browser to `checkout.redirect.url` with a form POST of `checkout.redirect.fields`.

### 5. Handle the return

```ts
import { createCallbackHandler } from "@paisakit/core";

const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveResult(payment),
  redirectTo: (payment) => (payment?.status === "paid" ? "/thank-you" : "/payment-status"),
});
```

Pass the request's method, headers, query and raw body to `handle`, and send back the status, headers and body it returns. A complete server using only Node is in `scripts/ubl-sandbox.mjs` in the repository.

### 6. Go live

Set `environment: "production"` and the `baseUrl` from your bank.

## API reference

### `createUblProvider(config)`

| Field                              | Required      | Meaning                                                    |
| ---------------------------------- | ------------- | ---------------------------------------------------------- |
| `customer`, `userName`, `password` | Yes           | Issued by the bank. The password also signs the return URL |
| `environment`                      | No            | `sandbox` (default) or `production`                        |
| `baseUrl`                          | In production | Gateway URL including the port                             |
| `store`, `terminal`                | No            | `0000` when not set                                        |
| `refundsEnabled`                   | No            | Adds `refund`. Off by default                              |
| `timeoutMs`                        | No            | Per request, 30 seconds by default                         |
| `logger`                           | No            | A PaisaKit logger                                          |

### `createCheckout({ orderId, amount, returnUrl, description })`

Returns `redirect` and `providerTransactionId`. `orderId` is 1 to 16 printable characters. `description` is shown to the customer, cut to 25 characters.

### Payment result

| Field                     | Meaning                                                                                         |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| `status`                  | `paid`, `pending`, `failed` or `cancelled` (the customer pressed Cancel). Decide with this only |
| `orderId`, `amount`       | From your signed return URL                                                                     |
| `providerTransactionId`   | UBL's transaction id                                                                            |
| `providerCode`, `message` | UBL's response code and description, when UBL answered                                          |
| `approvalCode`            | The bank's authorization code for a paid payment. Keep it                                       |

### `refund({ orderId, providerTransactionId, amount, originalAmount })`

`amount` must equal `originalAmount`. Returns `status` (`refunded`, `pending` or `failed`), `providerCode`, `message` and `approvalCode`. A `pending` refund must be checked with the bank before trying again.

### Errors

A `PaisaKitError` with `CONFIG_ERROR`, `VALIDATION_ERROR`, `NETWORK_ERROR` (no answer at checkout) or `PROVIDER_ERROR` (checkout refused).

## Rules to follow

- Never move an order that is `paid` to another state. A reloaded return page asks the bank again.
- A `pending` payment is unknown, not failed. Check it in the bank's merchant portal.

## Sandbox results

Checked on the demo account in December 2026.

| Case                                       | Result                                            |
| ------------------------------------------ | ------------------------------------------------- |
| PKR checkout and successful card payment   | `paid`, code `0`                                  |
| Finalization called twice for a paid order | `paid` both times                                 |
| Declined card (not sufficient funds)       | `failed`, code `51`                               |
| Customer pressed Cancel                    | `cancelled`, code `6824`                          |
| Finalization without paying                | `failed`, code `6820`                             |
| Finalization of an unknown transaction     | `failed`, code `6804`                             |
| Refund minutes after payment               | Refused, code `6888` "Not enough captured amount" |
| Refund sent later                          | Succeeded, code `0`                               |
| Refund of an unpaid order                  | Refused, code `6837`                              |

An approval code was returned for each paid payment. The same results were seen through the Express, Next.js and NestJS adapters. Not yet checked: a pending result and a refund in production.

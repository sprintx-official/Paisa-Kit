# @paisakit/ubl

Unofficial PaisaKit provider for UBL hosted card checkout. Not affiliated with or endorsed by UBL.

| Feature                      | Supported                        |
| ---------------------------- | -------------------------------- |
| Hosted card checkout         | Yes                              |
| Verification by finalization | Yes                              |
| Refund                       | Full amount only, off by default |
| Status check                 | No                               |

## Use

```ts
import { createCallbackHandler, Money } from "@paisakit/core";
import { createUblProvider } from "@paisakit/ubl";

const ubl = createUblProvider({
  customer: process.env.UBL_CUSTOMER ?? "",
  userName: process.env.UBL_USERNAME ?? "",
  password: process.env.UBL_PASSWORD ?? "",
});

const checkout = await ubl.createCheckout({
  orderId: "ORD-1001",
  amount: Money.fromMajor("500.00"),
  returnUrl: "https://shop.example/payments/ubl/return",
});
```

Send the customer's browser to `checkout.redirect.url` with a form POST of `checkout.redirect.fields`.
Handle the return URL with the shared handler:

```ts
const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrderStatus(payment.orderId, payment.status),
  redirectTo: (payment) => (payment?.status === "paid" ? "/thank-you" : "/payment-status"),
});
```

## Rules to follow

- Never move an order that is `paid` to another state. A reloaded return page asks the bank again.
- A `pending` payment is unknown, not failed. Check it in the bank's merchant portal.
- Order ids are at most 16 characters.
- In production set `environment: "production"` and the `baseUrl` your bank gives you.
- Set `refundsEnabled: true` only after the bank has enabled refunds for your account.

## Sandbox run

Put `UBL_CUSTOMER`, `UBL_USERNAME` and `UBL_PASSWORD` in `.env.local` (never committed), then from the repository root:

```
pnpm build
node --env-file=.env.local scripts/ubl-sandbox.mjs
```

Open http://localhost:3000. Add `UBL_TRY_REFUND=1` to try a refund.

## Sandbox results

Checked on the demo account in December 2026.

| Case                                       | Result                |
| ------------------------------------------ | --------------------- |
| PKR checkout and successful card payment   | `paid`, code `0`      |
| Finalization called twice for a paid order | `paid` both times     |
| Finalization without paying                | `failed`, code `6820` |
| Finalization of an unknown transaction     | `failed`, code `6804` |
| Refund                                     | Refused               |

Not yet checked: a declined card, a pending result and a successful refund.

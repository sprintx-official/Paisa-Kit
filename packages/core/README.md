# @paisakit/core

The shared part of PaisaKit, an open-source SDK for Pakistani wallet and bank payments. Unofficial: not affiliated with or endorsed by any provider. It runs on your server with your own merchant account and never holds money.

Provider and adapter packages build on this one. Install it together with them.

## What is in it

| Part             | Exports                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| Money            | `Money`, an integer count of paisa                                      |
| Payment states   | `PAYMENT_STATUSES`, `canTransition`, `isTerminalStatus`                 |
| Errors           | `PaisaKitError`, `isPaisaKitError`                                      |
| Callback handler | `createCallbackHandler`, `checkoutResponse`, `MemoryDedupeStore`        |
| Safe HTTP client | `HttpClient`: TLS always checked, a timeout means `pending`             |
| Logging          | `createLogger`, `redact`: secrets and personal data are hidden          |
| Signing          | `hmac`, `hash`, `safeEqual`                                             |
| Provider types   | `PaymentProvider`, `PaymentResult`, `VerifiedPayment` and related types |

## Amounts

```ts
import { Money } from "@paisakit/core";

const amount = Money.fromMajor("500.00");

amount.toMinorString();
amount.toDecimalString();
```

Pass rupees as a string. `fromMajor` rejects extra decimal places instead of rounding them.

## Callbacks

```ts
import { createCallbackHandler } from "@paisakit/core";

const handle = createCallbackHandler({
  provider,
  onPayment: (payment) => saveResult(payment),
});
```

`onPayment` is called only for verified results, and also for `pending`, `failed` and `cancelled` ones. Mark an order paid only when `payment.status` is `paid`.

The built-in duplicate check keeps its list in memory. With more than one server, pass your own `store`.

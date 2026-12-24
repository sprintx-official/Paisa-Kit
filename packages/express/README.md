# @paisakit/express

PaisaKit adapter for Express 4 and 5.

```ts
import { paymentReturn, sendToPayment } from "@paisakit/express";

app.all("/payments/return", paymentReturn(handle));

app.get("/checkout", async (req, res) => {
  const checkout = await provider.createCheckout(order);
  sendToPayment(res, checkout.redirect);
});
```

`handle` comes from `createCallbackHandler`. If a provider signs the raw body, register the return route before any body parser.

A runnable app is in `apps/express-example` in the repository.

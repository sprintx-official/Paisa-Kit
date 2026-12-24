# @paisakit/next

PaisaKit adapter for Next.js App Router route handlers.

```ts
// app/payments/return/route.ts
import { paymentReturn } from "@paisakit/next";

const route = paymentReturn(handle);
export const GET = route;
export const POST = route;

// app/checkout/route.ts
import { sendToPayment } from "@paisakit/next";

export async function GET() {
  const checkout = await provider.createCheckout(order);
  return sendToPayment(checkout.redirect);
}
```

`handle` comes from `createCallbackHandler`. The Pages Router is not supported.

A runnable app is in `apps/next-example` in the repository.

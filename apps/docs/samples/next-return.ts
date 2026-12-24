import { createCallbackHandler } from "@paisakit/core";
import { paymentReturn } from "@paisakit/next";
import { saveOrder, ubl } from "./shop.js";

const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrder(payment),
  redirectTo: (payment) =>
    payment ? `/orders/${payment.orderId}` : "/payment-problem",
});

export const POST = paymentReturn(handle);

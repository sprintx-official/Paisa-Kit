import { createCallbackHandler } from "@paisakit/core";
import { paymentReturn } from "@paisakit/next";
import { saveOrder, ubl } from "./shop.js";

const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrder(payment),
  redirectTo: (payment) => `/orders/${payment?.orderId}`,
});

export const POST = paymentReturn(handle);

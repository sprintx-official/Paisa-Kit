import { createCallbackHandler } from "@paisakit/core";
import { saveOrder, ubl } from "./shop.js";

export const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrder(payment),
  redirectTo: (payment) => {
    if (!payment) return "/payment-problem";
    if (payment.status === "paid") return "/thank-you";
    if (payment.status === "cancelled") return "/checkout";
    return `/orders/${payment.orderId}`;
  },
});

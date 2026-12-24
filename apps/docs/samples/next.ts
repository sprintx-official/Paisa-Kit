import { Money, createCallbackHandler } from "@paisakit/core";
import { paymentReturn, sendToPayment } from "@paisakit/next";
import { saveOrder, ubl } from "./shop.js";

const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrder(payment),
  redirectTo: (payment) =>
    payment ? `/orders/${payment.orderId}` : "/payment-problem",
});

export const POST = paymentReturn(handle);

export async function GET() {
  const checkout = await ubl.createCheckout({
    orderId: "ORD-1001",
    amount: Money.fromMajor("500.00"),
    returnUrl: "https://shop.example/checkout",
  });
  return sendToPayment(checkout.redirect);
}

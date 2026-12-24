import { Money } from "@paisakit/core";
import { sendToPayment } from "@paisakit/next";
import { ubl } from "./shop.js";

export async function GET() {
  const checkout = await ubl.createCheckout({
    orderId: "ORD-1001",
    amount: Money.fromMajor("500.00"),
    returnUrl: "https://shop.example/payments/return",
  });
  return sendToPayment(checkout.redirect);
}

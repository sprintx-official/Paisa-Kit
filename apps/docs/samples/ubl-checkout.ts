import { Money } from "@paisakit/core";
import { ubl } from "./shop.js";

export async function startPayment(orderId: string) {
  const checkout = await ubl.createCheckout({
    orderId,
    amount: Money.fromMajor("500.00"),
    description: "Two cotton shirts",
    returnUrl: "https://shop.example/payments/return",
  });

  return {
    transactionId: checkout.providerTransactionId,
    redirect: checkout.redirect,
  };
}

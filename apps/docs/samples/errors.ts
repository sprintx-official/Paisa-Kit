import { Money, isPaisaKitError } from "@paisakit/core";
import { ubl } from "./shop.js";

try {
  await ubl.createCheckout({
    orderId: "ORD-1001",
    amount: Money.fromMajor("500.00"),
    returnUrl: "https://shop.example/payments/return",
  });
} catch (error) {
  if (
    isPaisaKitError(error) &&
    error.code === "NETWORK_ERROR"
  ) {
    process.stdout.write(
      "The bank did not answer. Try again.\n",
    );
  } else {
    throw error;
  }
}

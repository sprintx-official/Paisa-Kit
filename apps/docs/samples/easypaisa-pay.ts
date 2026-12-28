import { Money } from "@paisakit/core";
import { easypaisa } from "./easypaisa-setup.js";

export async function startPayment(orderId: string) {
  const started = await easypaisa.payWithWallet?.({
    orderId,
    amount: Money.fromMajor("500.00"),
    mobile: "03000000000",
    email: "buyer@shop.example",
  });

  return started?.status;
}

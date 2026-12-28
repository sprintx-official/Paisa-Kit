import type { Money } from "@paisakit/core";
import { easypaisa } from "./easypaisa-setup.js";

export async function confirmPayment(
  orderId: string,
  price: Money,
) {
  const result = await easypaisa.getStatus?.({ orderId });

  if (result?.status !== "paid") {
    return result?.status ?? "pending";
  }
  return result.amount?.equals(price) ? "paid" : "review";
}

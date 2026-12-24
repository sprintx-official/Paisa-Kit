import { Money } from "@paisakit/core";
import { sendToPayment } from "@paisakit/next";
import { appUrl, payments } from "../../lib/payments.js";

export const dynamic = "force-dynamic";

export async function GET() {
  const checkout = await payments().ubl.createCheckout({
    orderId: `N${Date.now().toString(36)}`,
    amount: Money.fromMajor("10.00"),
    returnUrl: `${appUrl}/return`,
  });
  return sendToPayment(checkout.redirect);
}

import type { VerifiedPayment } from "@paisakit/core";
import { createUblProvider } from "@paisakit/ubl";

export const ubl = createUblProvider({
  customer: process.env["UBL_CUSTOMER"] ?? "",
  userName: process.env["UBL_USERNAME"] ?? "",
  password: process.env["UBL_PASSWORD"] ?? "",
});

export function saveOrder(payment: VerifiedPayment): void {
  process.stdout.write(
    `${payment.orderId}: ${payment.status}\n`,
  );
}

import { Money } from "@paisakit/core";
import { createUblProvider } from "@paisakit/ubl";

const ubl = createUblProvider({
  customer: process.env["UBL_CUSTOMER"] ?? "",
  userName: process.env["UBL_USERNAME"] ?? "",
  password: process.env["UBL_PASSWORD"] ?? "",
  refundsEnabled: true,
});

export async function refundOrder(
  orderId: string,
  transactionId: string,
  paidAmount: string,
) {
  const amount = Money.fromMajor(paidAmount);
  const result = await ubl.refund?.({
    orderId,
    providerTransactionId: transactionId,
    amount,
    originalAmount: amount,
  });
  return result?.status;
}

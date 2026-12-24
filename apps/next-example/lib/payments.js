import { createCallbackHandler } from "@paisakit/core";
import { createUblProvider } from "@paisakit/ubl";

export const appUrl = process.env.APP_URL ?? "http://localhost:3000";

let cached;

export function payments() {
  if (!cached) {
    const ubl = createUblProvider({
      customer: process.env.UBL_CUSTOMER ?? "",
      userName: process.env.UBL_USERNAME ?? "",
      password: process.env.UBL_PASSWORD ?? "",
      ...(process.env.UBL_BASE_URL ? { baseUrl: process.env.UBL_BASE_URL } : {}),
    });
    const handle = createCallbackHandler({
      provider: ubl,
      onPayment: (payment) => {
        process.stdout.write(`order ${payment.orderId}: ${payment.status}\n`);
      },
      redirectTo: (payment) => `/result?status=${payment?.status ?? "problem"}`,
    });
    cached = { ubl, handle };
  }
  return cached;
}

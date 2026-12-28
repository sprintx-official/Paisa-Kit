import { Money, createCallbackHandler } from "@paisakit/core";
import { paymentReturn, sendToPayment } from "@paisakit/express";
import { createUblProvider } from "@paisakit/ubl";
import express from "express";
import { wallet } from "./wallet.mjs";

const appUrl = process.env.APP_URL ?? "http://localhost:3000";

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

const app = express();

app.all("/return", paymentReturn(handle));
app.use("/wallet", wallet);

app.get("/", (_req, res) => {
  res.send(
    '<!doctype html><a href="/checkout">Pay PKR 10.00</a> <a href="/wallet">Pay with Easypaisa</a>',
  );
});

app.get("/checkout", async (_req, res) => {
  const checkout = await ubl.createCheckout({
    orderId: `E${Date.now().toString(36)}`,
    amount: Money.fromMajor("10.00"),
    returnUrl: `${appUrl}/return`,
  });
  sendToPayment(res, checkout.redirect);
});

app.get("/result", (req, res) => {
  res.type("text").send(`Payment status: ${String(req.query.status)}`);
});

app.listen(Number(new URL(appUrl).port || 3000), () => {
  process.stdout.write(`Open ${appUrl}\n`);
});

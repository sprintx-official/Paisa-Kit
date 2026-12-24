const {
  Money,
  createCallbackHandler,
} = require("@paisakit/core");
const {
  paymentReturn,
  sendToPayment,
} = require("@paisakit/express");
const express = require("express");
const { saveOrder, ubl } = require("./shop.cjs");

const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrder(payment),
  redirectTo: (payment) =>
    payment ? `/orders/${payment.orderId}` : "/payment-problem",
});

const app = express();

app.all("/payments/return", paymentReturn(handle));

app.get("/checkout", async (_req, res) => {
  const checkout = await ubl.createCheckout({
    orderId: "ORD-1001",
    amount: Money.fromMajor("500.00"),
    returnUrl: "https://shop.example/payments/return",
  });
  sendToPayment(res, checkout.redirect);
});

app.listen(3000);

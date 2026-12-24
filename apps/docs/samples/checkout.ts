import { Money } from "@paisakit/core";
import { createUblProvider } from "@paisakit/ubl";

const ubl = createUblProvider({
  customer: process.env["UBL_CUSTOMER"] ?? "",
  userName: process.env["UBL_USERNAME"] ?? "",
  password: process.env["UBL_PASSWORD"] ?? "",
});

export const checkout = await ubl.createCheckout({
  orderId: "ORD-1001",
  amount: Money.fromMajor("500.00"),
  returnUrl: "https://shop.example/payments/return",
});

export const { url, fields } = checkout.redirect;

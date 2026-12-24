import { Controller, Get, Res } from "@nestjs/common";
import { Money } from "@paisakit/core";
import { sendToPayment } from "@paisakit/nestjs";
import type { Response } from "express";
import { ubl } from "./shop.js";

@Controller("checkout")
export class CheckoutController {
  @Get()
  async start(@Res() res: Response) {
    const checkout = await ubl.createCheckout({
      orderId: "ORD-1001",
      amount: Money.fromMajor("500.00"),
      returnUrl: "https://shop.example/payments/return",
    });
    sendToPayment(res, checkout.redirect);
  }
}

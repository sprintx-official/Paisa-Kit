import { Controller, Get, Header, Query, Res } from "@nestjs/common";
import { Money } from "@paisakit/core";
import { sendToPayment } from "@paisakit/nestjs";
import type { Response } from "express";
import { appUrl, ubl } from "./payments.js";

@Controller()
export class ShopController {
  @Get()
  @Header("content-type", "text/html; charset=utf-8")
  home(): string {
    return '<!doctype html><a href="/checkout">Pay PKR 10.00</a> <a href="/wallet">Pay with Easypaisa</a>';
  }

  @Get("checkout")
  async checkout(@Res() res: Response): Promise<void> {
    const checkout = await ubl.createCheckout({
      orderId: `S${Date.now().toString(36)}`,
      amount: Money.fromMajor("10.00"),
      returnUrl: `${appUrl}/return`,
    });
    sendToPayment(res, checkout.redirect);
  }

  @Get("result")
  @Header("content-type", "text/plain; charset=utf-8")
  result(@Query("status") status: string): string {
    return `Payment status: ${status}`;
  }
}

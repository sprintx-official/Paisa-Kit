import { Body, Controller, Get, Header, HttpException, Post, Query } from "@nestjs/common";
import { Money, isPaisaKitError, type PaymentProvider } from "@paisakit/core";
import { createEasypaisaProvider } from "@paisakit/easypaisa";

const price = Money.fromMajor("10.00");
const form = `<!doctype html><form method="post" action="/wallet">
<p><label>Mobile <input name="mobile" placeholder="03XXXXXXXXX" required></label></p>
<p><label>Email <input name="email" type="email" required></label></p>
<button>Pay PKR 10.00 with Easypaisa</button></form>`;

let cached: PaymentProvider | undefined;

function easypaisa(): PaymentProvider {
  cached ??= createEasypaisaProvider({
    storeId: process.env["EASYPAISA_STORE_ID"] ?? "",
    userName: process.env["EASYPAISA_USERNAME"] ?? "",
    password: process.env["EASYPAISA_PASSWORD"] ?? "",
    accountNumber: process.env["EASYPAISA_ACCOUNT_NUMBER"] ?? "",
    privateKey: process.env["EASYPAISA_PRIVATE_KEY"] ?? "",
    easypaisaPublicKey: process.env["EASYPAISA_PUBLIC_KEY"] ?? "",
    ...(process.env["EASYPAISA_BASE_URL"] ? { baseUrl: process.env["EASYPAISA_BASE_URL"] } : {}),
  });
  return cached;
}

function asHttp(error: unknown): unknown {
  return isPaisaKitError(error) ? new HttpException(`${error.code}: ${error.message}`, 400) : error;
}

@Controller("wallet")
export class WalletController {
  @Get()
  @Header("content-type", "text/html; charset=utf-8")
  show(): string {
    return form;
  }

  @Post()
  @Header("content-type", "text/html; charset=utf-8")
  async pay(@Body() body: { mobile?: string; email?: string }): Promise<string> {
    const orderId = `W${Date.now().toString(36)}`;
    try {
      const started = await easypaisa().payWithWallet?.({
        orderId,
        amount: price,
        mobile: String(body.mobile ?? ""),
        email: String(body.email ?? ""),
      });
      return `<!doctype html><p>Payment status: ${started?.status}</p><a href="/wallet/status?order=${orderId}">Check status</a>`;
    } catch (error) {
      throw asHttp(error);
    }
  }

  @Get("status")
  @Header("content-type", "text/plain; charset=utf-8")
  async status(@Query("order") order: string): Promise<string> {
    try {
      const result = await easypaisa().getStatus?.({ orderId: String(order ?? "") });
      const wrongAmount = result?.status === "paid" && !result.amount?.equals(price);
      return `Payment status: ${wrongAmount ? "amount mismatch" : result?.status}`;
    } catch (error) {
      throw asHttp(error);
    }
  }
}

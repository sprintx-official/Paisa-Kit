import { Money, isPaisaKitError } from "@paisakit/core";
import { createEasypaisaProvider } from "@paisakit/easypaisa";
import express from "express";

const price = Money.fromMajor("10.00");
const form = `<!doctype html><form method="post" action="/wallet">
<p><label>Mobile <input name="mobile" placeholder="03XXXXXXXXX" required></label></p>
<p><label>Email <input name="email" type="email" required></label></p>
<button>Pay PKR 10.00 with Easypaisa</button></form>`;

let cached;

function easypaisa() {
  cached ??= createEasypaisaProvider({
    storeId: process.env.EASYPAISA_STORE_ID ?? "",
    userName: process.env.EASYPAISA_USERNAME ?? "",
    password: process.env.EASYPAISA_PASSWORD ?? "",
    accountNumber: process.env.EASYPAISA_ACCOUNT_NUMBER ?? "",
    privateKey: process.env.EASYPAISA_PRIVATE_KEY ?? "",
    easypaisaPublicKey: process.env.EASYPAISA_PUBLIC_KEY ?? "",
    ...(process.env.EASYPAISA_BASE_URL ? { baseUrl: process.env.EASYPAISA_BASE_URL } : {}),
  });
  return cached;
}

function fail(res, error) {
  if (!isPaisaKitError(error)) throw error;
  res.status(400).type("text").send(`${error.code}: ${error.message}`);
}

export const wallet = express.Router();

wallet.get("/", (_req, res) => {
  res.send(form);
});

wallet.post("/", express.urlencoded({ extended: false }), async (req, res) => {
  const orderId = `W${Date.now().toString(36)}`;
  try {
    const started = await easypaisa().payWithWallet({
      orderId,
      amount: price,
      mobile: String(req.body?.mobile ?? ""),
      email: String(req.body?.email ?? ""),
    });
    res.send(
      `<!doctype html><p>Payment status: ${started.status}</p><a href="/wallet/status?order=${orderId}">Check status</a>`,
    );
  } catch (error) {
    fail(res, error);
  }
});

wallet.get("/status", async (req, res) => {
  try {
    const result = await easypaisa().getStatus({ orderId: String(req.query.order ?? "") });
    const wrongAmount = result.status === "paid" && !result.amount?.equals(price);
    res.type("text").send(`Payment status: ${wrongAmount ? "amount mismatch" : result.status}`);
  } catch (error) {
    fail(res, error);
  }
});

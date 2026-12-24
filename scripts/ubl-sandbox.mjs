import { createServer } from "node:http";
import { Money, createCallbackHandler } from "../packages/core/dist/index.js";
import { createUblProvider } from "../packages/ubl/dist/index.js";

const PORT = 3000;
const print = (line) => process.stdout.write(`${line}\n`);
const origin = `http://localhost:${PORT}`;
const refundsEnabled = process.env.UBL_TRY_REFUND === "1";

const ubl = createUblProvider({
  customer: process.env.UBL_CUSTOMER ?? "",
  userName: process.env.UBL_USERNAME ?? "",
  password: process.env.UBL_PASSWORD ?? "",
  ...(process.env.UBL_BASE_URL ? { baseUrl: process.env.UBL_BASE_URL } : {}),
  refundsEnabled,
});

const paid = new Map();

const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => {
    print(
      `payment ${payment.orderId}: ${payment.status} ${payment.providerCode ?? ""} approval=${payment.approvalCode ?? "none"} ${payment.message ?? ""}`,
    );
    if (payment.status === "paid") paid.set(payment.orderId, payment);
  },
  redirectTo: (payment) =>
    payment
      ? `/done?order=${payment.orderId}&status=${payment.status}&code=${payment.providerCode ?? ""}`
      : "/done?status=problem",
});

const escape = (value) =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

function page(res, body) {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(`<!doctype html><meta charset="utf-8">${body}`);
}

async function route(req, res) {
  const url = new URL(req.url ?? "/", origin);
  if (url.pathname === "/") {
    const checkout = await ubl.createCheckout({
      orderId: `T${Date.now().toString(36)}`,
      amount: Money.fromMajor(process.env.UBL_AMOUNT ?? "10.00"),
      returnUrl: `${origin}/return`,
    });
    const inputs = Object.entries(checkout.redirect.fields ?? {})
      .map(([name, value]) => `<input type="hidden" name="${name}" value="${escape(value)}">`)
      .join("");
    return page(
      res,
      `<form method="post" action="${escape(checkout.redirect.url)}">${inputs}<button>Pay</button></form>`,
    );
  }
  if (url.pathname === "/return") {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const answer = await handle({
      method: req.method ?? "GET",
      headers: req.headers,
      query: Object.fromEntries(url.searchParams),
      rawBody: Buffer.concat(chunks).toString("utf8"),
    });
    print(`return -> ${answer.status} ${answer.headers.location ?? answer.body}`);
    res.writeHead(answer.status, answer.headers);
    return res.end(answer.body);
  }
  if (url.pathname === "/refund" && ubl.refund) {
    const payment = paid.get(url.searchParams.get("order") ?? "");
    if (!payment) return page(res, "No paid order with that id in this run.");
    const result = await ubl.refund({
      orderId: payment.orderId,
      providerTransactionId: payment.providerTransactionId,
      amount: payment.amount,
      originalAmount: payment.amount,
    });
    print(`refund -> ${result.status} ${result.providerCode ?? ""} ${result.message ?? ""}`);
    return page(res, escape(`Refund: ${result.status} ${result.message ?? ""}`));
  }
  if (url.pathname === "/done") {
    const order = url.searchParams.get("order") ?? "";
    const link =
      ubl.refund && paid.has(order)
        ? `<p><a href="/refund?order=${encodeURIComponent(order)}">Try a refund</a>`
        : "";
    return page(res, `<pre>${escape(url.search)}</pre>${link}<p><a href="/">Pay again</a>`);
  }
  res.writeHead(404).end();
}

createServer((req, res) => {
  route(req, res).catch((error) => {
    print(`${error.code ?? ""} ${error.message}`);
    res.writeHead(500).end("Something went wrong. See the terminal.");
  });
}).listen(PORT, "127.0.0.1", () => print(`Open ${origin}`));

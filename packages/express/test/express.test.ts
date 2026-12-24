import { createRequire } from "node:module";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import express from "express";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Money, createCallbackHandler, type VerifiedPayment } from "@paisakit/core";
import { paymentReturn, sendToPayment } from "@paisakit/express";
import { createMockUblGateway, type MockUblGateway } from "@paisakit/testing";
import { createUblProvider } from "@paisakit/ubl";

const express4 = createRequire(import.meta.url)("express4") as typeof express;

let gateway: MockUblGateway;
const servers: Server[] = [];

beforeAll(async () => {
  gateway = await createMockUblGateway();
});

afterAll(async () => {
  for (const server of servers) server.closeAllConnections();
  await Promise.all(servers.map((s) => new Promise((done) => s.close(done))));
  await gateway.close();
});

async function listen(app: express.Express): Promise<string> {
  const server = app.listen(0, "127.0.0.1");
  servers.push(server);
  await new Promise((done) => server.once("listening", done));
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const ubl = () =>
  createUblProvider({
    customer: "Test Customer",
    userName: "test-user",
    password: "test-password-not-real",
    baseUrl: gateway.url,
  });

async function start(factory: typeof express, parser?: "urlencoded" | "raw") {
  const provider = ubl();
  const onPayment = vi.fn<(payment: VerifiedPayment) => void>();
  const handle = createCallbackHandler({
    provider,
    onPayment,
    redirectTo: (payment) => `/done/${payment?.status ?? "problem"}`,
  });
  const app = factory();
  if (parser === "urlencoded") app.use(factory.urlencoded({ extended: false }));
  if (parser === "raw") app.use(factory.raw({ type: "*/*" }));
  const router = factory.Router();
  router.all("/return", paymentReturn(handle));
  app.use("/payments", router);
  app.get("/checkout", (_req, res) => {
    void provider
      .createCheckout({
        orderId: "ORD-1",
        amount: Money.fromMajor("10"),
        returnUrl: "https://shop.example/payments/return",
      })
      .then((checkout) => sendToPayment(res, checkout.redirect));
  });
  return { base: await listen(app), onPayment };
}

async function payAndReturn(base: string) {
  const page = await fetch(`${base}/checkout`);
  const html = await page.text();
  const transactionId = /name="TransactionID" value="([^"]+)"/.exec(html)?.[1] ?? "";
  const signed = new URL(String(gateway.requests.at(-1)?.payload["ReturnPath"]));
  const response = await fetch(`${base}/payments/return${signed.search}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ TransactionID: transactionId }).toString(),
    redirect: "manual",
  });
  return { page, html, response };
}

describe.each([
  ["Express 5", express],
  ["Express 4", express4],
])("%s adapter", (_name, factory) => {
  it.each([undefined, "urlencoded", "raw"] as const)(
    "handles the return with body parser %s",
    async (parser) => {
      const { base, onPayment } = await start(factory, parser);
      const { page, html, response } = await payAndReturn(base);
      expect(page.status).toBe(200);
      expect(html).toContain('method="post"');
      expect(response.status).toBe(303);
      expect(response.headers.get("location")).toBe("/done/paid");
      expect(onPayment).toHaveBeenCalledTimes(1);
    },
  );

  it("refuses a body that is too large", async () => {
    const { base, onPayment } = await start(factory);
    const response = await fetch(`${base}/payments/return`, {
      method: "POST",
      body: "x".repeat(200_000),
      redirect: "manual",
    });
    expect(response.status).toBe(413);
    expect(onPayment).not.toHaveBeenCalled();
  });
});

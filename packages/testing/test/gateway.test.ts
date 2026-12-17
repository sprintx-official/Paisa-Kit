import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { HttpClient, Money, createCallbackHandler, type VerifiedPayment } from "@paisakit/core";
import {
  MOCK_SCENARIOS,
  createMockGateway,
  createMockProvider,
  signMockFields,
  type MockGateway,
  type MockScenario,
} from "@paisakit/testing";

let gateway: MockGateway;
let merchant: Server;
let merchantUrl: string;
let handlerImpl: (
  rawBody: string,
  contentType: string,
) => Promise<{ status: number; body: string }>;

beforeAll(async () => {
  gateway = await createMockGateway();
  // A tiny stand-in for the merchant's callback endpoint (what an adapter would provide).
  merchant = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      void handlerImpl(Buffer.concat(chunks).toString(), String(req.headers["content-type"])).then(
        (r) => {
          res.writeHead(r.status).end(r.body);
        },
      );
    });
  });
  await new Promise<void>((r) => merchant.listen(0, "127.0.0.1", r));
  merchantUrl = `http://127.0.0.1:${(merchant.address() as AddressInfo).port}/callback`;
});

afterAll(async () => {
  merchant.closeAllConnections();
  await new Promise<void>((r) => merchant.close(() => r()));
  await gateway.close();
});

beforeEach(() => gateway.reset());
afterEach(() => gateway.reset());

const provider = (callbackUrl?: string, timeoutMs = 300) =>
  createMockProvider({
    baseUrl: gateway.url,
    secret: gateway.secret,
    timeoutMs,
    ...(callbackUrl ? { callbackUrl } : {}),
  });

describe("mock gateway: every outcome can be triggered from a test", () => {
  it("lists the six scenarios", () => {
    expect([...MOCK_SCENARIOS]).toEqual([
      "success",
      "failure",
      "cancel",
      "timeout",
      "tampered_hash",
      "duplicate_callback",
    ]);
  });

  it("success", async () => {
    const result = await provider().payWithWallet!({
      orderId: "S1",
      amount: Money.fromMajor("100.50"),
      mobile: "03001234567",
    });
    expect(result).toMatchObject({ status: "paid", orderId: "S1" });
    expect(result.amount?.toDecimalString()).toBe("100.50");
    expect(result.providerTransactionId).toMatch(/^MOCKTXN/);
  });

  it("failure", async () => {
    gateway.setDefaultScenario("failure");
    const result = await provider().payWithWallet!({
      orderId: "F1",
      amount: Money.fromMajor("5"),
      mobile: "03001234567",
    });
    expect(result).toMatchObject({ status: "failed", providerCode: "51" });
  });

  it("cancel", async () => {
    gateway.setDefaultScenario("cancel");
    const result = await provider().payWithWallet!({
      orderId: "C1",
      amount: Money.fromMajor("5"),
      mobile: "03001234567",
    });
    expect(result).toMatchObject({ status: "cancelled", providerCode: "17" });
  });

  it("timeout gives pending, and the charge is sent only once", async () => {
    gateway.setDefaultScenario("timeout");
    const result = await provider().payWithWallet!({
      orderId: "T1",
      amount: Money.fromMajor("5"),
      mobile: "03001234567",
    });
    expect(result.status).toBe("pending");
    await new Promise((r) => setTimeout(r, 400));
    expect(gateway.chargeCount("T1")).toBe(1);
  });

  it("tampered hash is rejected as SIGNATURE_INVALID", async () => {
    gateway.setDefaultScenario("tampered_hash");
    await expect(
      provider().payWithWallet!({
        orderId: "H1",
        amount: Money.fromMajor("5"),
        mobile: "03001234567",
      }),
    ).rejects.toMatchObject({ code: "SIGNATURE_INVALID" });
  });

  it("can pick the scenario per request with a header", async () => {
    const http = new HttpClient({ timeoutMs: 1000 });
    const res = await http.request({
      method: "POST",
      url: `${gateway.url}/api/charge`,
      headers: { "x-mock-scenario": "failure" },
      json: { orderId: "HDR", amount: "1.00" },
    });
    expect(res.outcome === "response" && JSON.parse(res.body).status).toBe("failed");
  });

  it("can change the scenario of an existing order (status check)", async () => {
    const p = provider();
    await p.createCheckout({
      orderId: "ST1",
      amount: Money.fromMajor("20"),
      returnUrl: "https://merchant.example/return",
    });
    gateway.setScenario("ST1", "success");
    expect(await p.getStatus!({ orderId: "ST1" })).toMatchObject({ status: "paid" });
    gateway.setScenario("ST1", "failure");
    expect(await p.getStatus!({ orderId: "ST1" })).toMatchObject({ status: "failed" });
    gateway.setScenario("ST1", "timeout");
    expect(await p.getStatus!({ orderId: "ST1" })).toMatchObject({ status: "pending" });
  });

  it("signs with the documented rule", () => {
    // Same values as spec/providers/example/vectors/signature.json
    expect(
      signMockFields(
        {
          orderId: "ORD-1001",
          amount: "1234.50",
          transactionId: "TXN-777",
          status: "success",
          responseCode: "00",
          hash: "x",
        },
        "test-secret-not-real",
      ),
    ).toBe("B235EABB5697F8590442AA5AE959EFCD0771FCA248DF5CEA3B8B8522AD2D35D3");
  });
});

describe("mock gateway: callbacks through the shared handler", () => {
  const run = async (scenario: MockScenario) => {
    const received: VerifiedPayment[] = [];
    const p = provider(merchantUrl);
    const handle = createCallbackHandler({
      provider: p,
      onPayment: (payment) => void received.push(payment),
    });
    handlerImpl = async (rawBody, contentType) => {
      const res = await handle({
        method: "POST",
        headers: { "content-type": contentType },
        query: {},
        rawBody,
      });
      return { status: res.status, body: res.body };
    };
    const checkout = await p.createCheckout({
      orderId: "CB1",
      amount: Money.fromMajor("250"),
      returnUrl: "https://merchant.example/return",
    });
    expect(checkout.redirect.url).toContain("/pay/CB1");
    gateway.setScenario("CB1", scenario);
    const deliveries = await gateway.sendCallback("CB1");
    return { received, deliveries };
  };

  it("success marks the payment paid", async () => {
    const { received, deliveries } = await run("success");
    expect(deliveries.map((d) => d.status)).toEqual([200]);
    expect(received).toHaveLength(1);
    expect(received[0]).toMatchObject({ status: "paid", orderId: "CB1", verified: true });
  });

  it("failure and cancel arrive as failed and cancelled", async () => {
    expect((await run("failure")).received[0]).toMatchObject({ status: "failed" });
    gateway.reset();
    expect((await run("cancel")).received[0]).toMatchObject({ status: "cancelled" });
  });

  it("tampered hash gets 400 and the app never hears about it", async () => {
    const { received, deliveries } = await run("tampered_hash");
    expect(deliveries.map((d) => d.status)).toEqual([400]);
    expect(received).toHaveLength(0);
  });

  it("duplicate callback is delivered twice but handled once", async () => {
    const { received, deliveries } = await run("duplicate_callback");
    expect(deliveries).toHaveLength(2);
    expect(deliveries.map((d) => JSON.parse(d.body).status)).toEqual(["ok", "duplicate"]);
    expect(received).toHaveLength(1);
  });

  it("timeout means no callback ever arrives, so nothing is marked paid", async () => {
    const { received, deliveries } = await run("timeout");
    expect(deliveries).toEqual([]);
    expect(received).toHaveLength(0);
  });
});

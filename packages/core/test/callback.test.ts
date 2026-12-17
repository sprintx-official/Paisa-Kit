import { describe, expect, it, vi } from "vitest";
import {
  Money,
  PaisaKitError,
  createCallbackHandler,
  parseBody,
  type CallbackRequest,
  type PaymentProvider,
  type VerifiedPayment,
} from "@paisakit/core";

function fakeProvider(
  verify: (req: CallbackRequest) => Promise<VerifiedPayment> | VerifiedPayment,
): PaymentProvider {
  return {
    id: "fake",
    capabilities: { hostedCheckout: true, walletPayment: false, statusCheck: false, refund: false },
    createCheckout: async () => {
      throw new Error("unused");
    },
    verifyCallback: async (req) => verify(req),
  };
}

const paid = (orderId = "ORD-1", status: VerifiedPayment["status"] = "paid"): VerifiedPayment => ({
  verified: true,
  provider: "fake",
  orderId,
  status,
  amount: Money.fromMajor("10"),
  providerTransactionId: "T1",
});

const input = (rawBody = "orderId=ORD-1", method = "POST") => ({
  method,
  headers: { "content-type": "application/x-www-form-urlencoded" },
  query: {},
  rawBody,
});

describe("callback handler", () => {
  it("calls onPayment once with the verified result and answers 200", async () => {
    const onPayment = vi.fn();
    const handle = createCallbackHandler({ provider: fakeProvider(() => paid()), onPayment });
    const res = await handle(input());
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ status: "ok" });
    expect(onPayment).toHaveBeenCalledTimes(1);
    expect(onPayment.mock.calls[0]?.[0]).toMatchObject({
      orderId: "ORD-1",
      status: "paid",
      verified: true,
    });
  });

  it("rejects a bad signature with 400 and never calls onPayment", async () => {
    const onPayment = vi.fn();
    const handle = createCallbackHandler({
      provider: fakeProvider(() => {
        throw new PaisaKitError("SIGNATURE_INVALID", "nope");
      }),
      onPayment,
    });
    const res = await handle(input());
    expect(res.status).toBe(400);
    expect(onPayment).not.toHaveBeenCalled();
  });

  it("handles a duplicate callback once", async () => {
    const onPayment = vi.fn();
    const handle = createCallbackHandler({ provider: fakeProvider(() => paid()), onPayment });
    const first = await handle(input());
    const second = await handle(input());
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(JSON.parse(second.body)).toEqual({ status: "duplicate" });
    expect(onPayment).toHaveBeenCalledTimes(1);
  });

  it("handles concurrent duplicates once", async () => {
    const onPayment = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 20));
    });
    const handle = createCallbackHandler({ provider: fakeProvider(() => paid()), onPayment });
    await Promise.all([handle(input()), handle(input()), handle(input())]);
    expect(onPayment).toHaveBeenCalledTimes(1);
  });

  it("lets a later status change through (pending, then paid)", async () => {
    const statuses: VerifiedPayment["status"][] = ["pending", "paid"];
    const onPayment = vi.fn();
    const handle = createCallbackHandler({
      provider: fakeProvider(() => paid("ORD-1", statuses.shift())),
      onPayment,
    });
    await handle(input());
    await handle(input());
    expect(onPayment.mock.calls.map((c) => c[0].status)).toEqual(["pending", "paid"]);
  });

  it("answers 500 and allows redelivery when onPayment throws", async () => {
    let fail = true;
    const onPayment = vi.fn(() => {
      if (fail) throw new Error("db down");
    });
    const handle = createCallbackHandler({ provider: fakeProvider(() => paid()), onPayment });
    expect((await handle(input())).status).toBe(500);
    fail = false;
    expect((await handle(input())).status).toBe(200);
    expect(onPayment).toHaveBeenCalledTimes(2);
  });

  it("answers 500 for unexpected provider errors and refuses unverified results", async () => {
    const onPayment = vi.fn();
    const boom = createCallbackHandler({
      provider: fakeProvider(() => {
        throw new Error("boom");
      }),
      onPayment,
    });
    expect((await boom(input())).status).toBe(500);
    const unverified = createCallbackHandler({
      provider: fakeProvider(() => ({ ...paid(), verified: false }) as unknown as VerifiedPayment),
      onPayment,
    });
    expect((await unverified(input())).status).toBe(500);
    expect(onPayment).not.toHaveBeenCalled();
  });

  it("rejects other HTTP methods", async () => {
    const handle = createCallbackHandler({
      provider: fakeProvider(() => paid()),
      onPayment: vi.fn(),
    });
    const res = await handle(input("", "DELETE"));
    expect(res.status).toBe(405);
    expect(res.headers["allow"]).toBe("GET, POST");
  });

  it("answers 400 for a malformed body and does not log the body", async () => {
    const logged: string[] = [];
    const logger = {
      debug: () => {},
      info: (m: string, c?: object) => logged.push(m + JSON.stringify(c)),
      warn: (m: string, c?: object) => logged.push(m + JSON.stringify(c)),
      error: (m: string, c?: object) => logged.push(m + JSON.stringify(c)),
    };
    const handle = createCallbackHandler({
      provider: fakeProvider((req) => paid(req.body["orderId"])),
      onPayment: vi.fn(),
      logger,
    });
    const res = await handle({
      method: "POST",
      headers: { "content-type": "application/json" },
      query: {},
      rawBody: '{"pp_Password":"hunter2", oops',
    });
    expect(res.status).toBe(400);
    expect(logged.join("")).not.toContain("hunter2");
  });
});

describe("parseBody", () => {
  it("reads form, JSON and query fields", () => {
    expect(
      parseBody({ method: "POST", headers: {}, query: { q: "1" }, rawBody: "a=1&b=x%20y" }),
    ).toEqual({
      q: "1",
      a: "1",
      b: "x y",
    });
    expect(
      parseBody({
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" } as never,
        query: {},
        rawBody: '{"a":"1","n":5,"ok":true,"nested":{"x":1},"list":[1]}',
      }),
    ).toEqual({ a: "1", n: "5", ok: "true" });
    expect(parseBody({ method: "GET", headers: {}, query: { a: "1" }, rawBody: "" })).toEqual({
      a: "1",
    });
  });
});

import { describe, expect, it, vi } from "vitest";
import {
  Money,
  PaisaKitError,
  createCallbackHandler,
  type PaymentProvider,
  type VerifiedPayment,
} from "@paisakit/core";

const payment = (status: VerifiedPayment["status"] = "paid"): VerifiedPayment => ({
  verified: true,
  provider: "fake",
  orderId: "ORD-1",
  status,
  amount: Money.fromMajor("10"),
});

function provider(verify: () => VerifiedPayment): PaymentProvider {
  return {
    id: "fake",
    capabilities: { hostedCheckout: true, walletPayment: false, statusCheck: false, refund: false },
    createCheckout: async () => {
      throw new Error("unused");
    },
    verifyCallback: async () => verify(),
  };
}

const input = (method = "POST") => ({ method, headers: {}, query: {}, rawBody: "a=1" });

const redirectTo = (result?: VerifiedPayment) =>
  result === undefined ? "/payment-problem" : `/result/${result.status}`;

describe("callback handler with redirectTo", () => {
  it("sends the customer to the page for the verified result", async () => {
    const handle = createCallbackHandler({
      provider: provider(() => payment("failed")),
      onPayment: vi.fn(),
      redirectTo,
    });
    const res = await handle(input());
    expect(res.status).toBe(303);
    expect(res.headers["location"]).toBe("/result/failed");
    expect(res.body).toBe("");
  });

  it("redirects a repeated visit the same way without handling it twice", async () => {
    const onPayment = vi.fn();
    const handle = createCallbackHandler({
      provider: provider(() => payment()),
      onPayment,
      redirectTo,
    });
    await handle(input());
    const again = await handle(input());
    expect(again.headers["location"]).toBe("/result/paid");
    expect(onPayment).toHaveBeenCalledTimes(1);
  });

  it("sends the customer to the problem page when the request is rejected", async () => {
    const handle = createCallbackHandler({
      provider: provider(() => {
        throw new PaisaKitError("SIGNATURE_INVALID", "nope");
      }),
      onPayment: vi.fn(),
      redirectTo,
    });
    expect((await handle(input())).headers["location"]).toBe("/payment-problem");
  });

  it("sends the customer to the problem page when onPayment fails", async () => {
    const handle = createCallbackHandler({
      provider: provider(() => payment()),
      onPayment: () => {
        throw new Error("db down");
      },
      redirectTo,
    });
    expect((await handle(input())).headers["location"]).toBe("/payment-problem");
  });

  it("keeps the normal reply when redirectTo itself throws", async () => {
    const handle = createCallbackHandler({
      provider: provider(() => payment()),
      onPayment: vi.fn(),
      redirectTo: () => {
        throw new Error("bug");
      },
    });
    const res = await handle(input());
    expect(res.status).toBe(200);
    expect(JSON.parse(res.body)).toEqual({ status: "ok" });
  });

  it("still refuses other methods without redirecting", async () => {
    const handle = createCallbackHandler({
      provider: provider(() => payment()),
      onPayment: vi.fn(),
      redirectTo,
    });
    expect((await handle(input("DELETE"))).status).toBe(405);
  });
});

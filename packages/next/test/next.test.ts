import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Money, createCallbackHandler } from "@paisakit/core";
import { paymentReturn, sendToPayment } from "@paisakit/next";
import { createMockUblGateway, type MockUblGateway } from "@paisakit/testing";
import { createUblProvider } from "@paisakit/ubl";

let gateway: MockUblGateway;

beforeAll(async () => {
  gateway = await createMockUblGateway();
});

afterAll(async () => {
  await gateway.close();
});

function setup() {
  const provider = createUblProvider({
    customer: "Test Customer",
    userName: "test-user",
    password: "test-password-not-real",
    baseUrl: gateway.url,
  });
  const onPayment = vi.fn();
  const route = paymentReturn(
    createCallbackHandler({
      provider,
      onPayment,
      redirectTo: (payment) => `/done/${payment?.status ?? "problem"}`,
    }),
  );
  return { provider, onPayment, route };
}

describe("Next.js adapter", () => {
  it("sends the customer to the payment page and handles the return", async () => {
    const { provider, onPayment, route } = setup();
    const checkout = await provider.createCheckout({
      orderId: "ORD-1",
      amount: Money.fromMajor("10"),
      returnUrl: "https://shop.example/return",
    });
    const page = sendToPayment(checkout.redirect);
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('method="post"');

    const signed = String(gateway.requests.at(-1)?.payload["ReturnPath"]);
    const response = await route(
      new Request(signed, {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          TransactionID: checkout.providerTransactionId ?? "",
        }).toString(),
      }),
    );
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/done/paid");
    expect(onPayment).toHaveBeenCalledTimes(1);
  });

  it("refuses a body that is too large", async () => {
    const { onPayment, route } = setup();
    const response = await route(
      new Request("https://shop.example/return", { method: "POST", body: "x".repeat(200_000) }),
    );
    expect(response.status).toBe(413);
    expect(onPayment).not.toHaveBeenCalled();
  });
});

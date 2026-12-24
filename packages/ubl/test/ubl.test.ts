import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Money, createCallbackHandler, type CallbackRequest } from "@paisakit/core";
import { createMockUblGateway, type MockUblGateway } from "@paisakit/testing";
import { createUblProvider, type UblConfig } from "@paisakit/ubl";

let gateway: MockUblGateway;

beforeAll(async () => {
  gateway = await createMockUblGateway();
});

afterAll(async () => {
  await gateway.close();
});

beforeEach(() => gateway.setOutcome("success"));

const config = (extra: Partial<UblConfig> = {}): UblConfig => ({
  customer: "Test Customer",
  userName: "test-user",
  password: "test-password-not-real",
  baseUrl: gateway.url,
  timeoutMs: 300,
  ...extra,
});

const order = (orderId = "ORD-1001", amount = "1234.50") => ({
  orderId,
  amount: Money.fromMajor(amount),
  returnUrl: "https://shop.example/payments/ubl?ref=a",
});

async function checkout(orderId = "ORD-1001", amount = "1234.50") {
  const provider = createUblProvider(config());
  const result = await provider.createCheckout(order(orderId, amount));
  const sent = gateway.requests.at(-1)?.payload ?? {};
  const returnUrl = new URL(String(sent["ReturnPath"]));
  const transactionId = result.redirect.fields?.["TransactionID"] ?? "";
  return { provider, result, sent, returnUrl, transactionId };
}

function comeBack(returnUrl: URL, transactionId: string): CallbackRequest {
  const query = Object.fromEntries(returnUrl.searchParams);
  return {
    method: "POST",
    headers: {},
    query,
    rawBody: `TransactionID=${transactionId}`,
    body: { ...query, TransactionID: transactionId },
  };
}

describe("UBL checkout", () => {
  it("registers the order and returns a POST redirect to the payment page", async () => {
    const { result, sent, returnUrl } = await checkout();
    expect(result).toMatchObject({ provider: "ubl", orderId: "ORD-1001", status: "created" });
    expect(result.redirect.method).toBe("POST");
    expect(result.redirect.url).toBe(`${gateway.url}/portal`);
    expect(result.redirect.fields?.["TransactionID"]).toBeTruthy();
    expect(sent).toMatchObject({
      Currency: "PKR",
      Amount: "1234.50",
      OrderID: "ORD-1001",
      OrderName: "Order ORD-1001",
      Channel: "Web",
      TransactionHint: "CPT:Y;VCC:Y;",
      Customer: "Test Customer",
      Store: "0000",
      Terminal: "0000",
      UserName: "test-user",
      Password: "test-password-not-real",
    });
    expect(returnUrl.searchParams.get("ref")).toBe("a");
    expect(returnUrl.searchParams.get("pk_order")).toBe("ORD-1001");
  });

  it("signs the return URL the way the spec says", async () => {
    const spec = JSON.parse(
      readFileSync(
        fileURLToPath(
          new URL("../../../spec/providers/ubl/vectors/signature.json", import.meta.url),
        ),
        "utf8",
      ),
    ) as {
      vectors: { inputs: { fields: Record<string, string> }; expected: { signature: string } }[];
    };
    for (const vector of spec.vectors) {
      const provider = createUblProvider(config({ password: "test-secret-not-real" }));
      await provider.createCheckout(
        order(vector.inputs.fields["pk_order"], vector.inputs.fields["pk_amount"]),
      );
      const url = new URL(String(gateway.requests.at(-1)?.payload["ReturnPath"]));
      expect(url.searchParams.get("pk_sig")).toBe(vector.expected.signature);
    }
  });

  it("rejects input UBL would not accept", async () => {
    const provider = createUblProvider(config());
    await expect(provider.createCheckout(order("x".repeat(17)))).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
    await expect(provider.createCheckout(order("ORD-1", "0"))).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  it("fails without retrying when registration gets no answer", async () => {
    gateway.setOutcome("timeout");
    const before = gateway.requests.length;
    await expect(createUblProvider(config()).createCheckout(order())).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });
    expect(gateway.requests).toHaveLength(before + 1);
  });

  it("fails when UBL refuses the registration", async () => {
    gateway.setOutcome("declined");
    await expect(createUblProvider(config()).createCheckout(order())).rejects.toMatchObject({
      code: "PROVIDER_ERROR",
    });
  });
});

describe("UBL return and finalization", () => {
  it("reports paid only after finalization says 0, with the three decimal amount", async () => {
    const { provider, returnUrl, transactionId } = await checkout();
    const payment = await provider.verifyCallback(comeBack(returnUrl, transactionId));
    expect(payment).toMatchObject({
      verified: true,
      status: "paid",
      orderId: "ORD-1001",
      providerTransactionId: transactionId,
      providerCode: "0",
    });
    expect(payment.amount?.toDecimalString()).toBe("1234.50");
    expect(gateway.requests.at(-1)).toMatchObject({
      operation: "Finalization",
      payload: { TransactionID: transactionId, Customer: "Test Customer" },
    });
  });

  it.each([
    ["declined", "failed"],
    ["cancelled", "cancelled"],
    ["pending", "pending"],
    ["timeout", "pending"],
    ["server_error", "pending"],
  ] as const)("maps %s to %s", async (outcome, status) => {
    const { provider, returnUrl, transactionId } = await checkout();
    gateway.setOutcome(outcome);
    const before = gateway.requests.length;
    const payment = await provider.verifyCallback(comeBack(returnUrl, transactionId));
    expect(payment).toMatchObject({ status, orderId: "ORD-1001" });
    expect(gateway.requests).toHaveLength(before + 1);
  });

  it.each(["wrong_order", "wrong_amount"] as const)("rejects %s", async (outcome) => {
    const { provider, returnUrl, transactionId } = await checkout();
    gateway.setOutcome(outcome);
    await expect(provider.verifyCallback(comeBack(returnUrl, transactionId))).rejects.toMatchObject(
      { code: "SIGNATURE_INVALID" },
    );
  });

  it("rejects an edited return URL without calling UBL", async () => {
    const { provider, returnUrl, transactionId } = await checkout();
    const before = gateway.requests.length;
    returnUrl.searchParams.set("pk_order", "ORD-9999");
    await expect(provider.verifyCallback(comeBack(returnUrl, transactionId))).rejects.toMatchObject(
      { code: "SIGNATURE_INVALID" },
    );
    expect(gateway.requests).toHaveLength(before);
  });

  it("needs a transaction id", async () => {
    const { provider, returnUrl, transactionId } = await checkout();
    const request = comeBack(returnUrl, transactionId);
    await expect(
      provider.verifyCallback({ ...request, rawBody: "", body: { ...request.query } }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });

  it("redirects the customer through the shared handler", async () => {
    const { provider, returnUrl, transactionId } = await checkout();
    const onPayment = vi.fn();
    const handle = createCallbackHandler({
      provider,
      onPayment,
      redirectTo: (payment) => `/done/${payment?.status ?? "problem"}`,
    });
    const res = await handle({
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      query: Object.fromEntries(returnUrl.searchParams),
      rawBody: `TransactionID=${transactionId}`,
    });
    expect(res.headers["location"]).toBe("/done/paid");
    expect(onPayment).toHaveBeenCalledTimes(1);
  });
});

describe("UBL refunds", () => {
  const input = {
    orderId: "ORD-1001",
    providerTransactionId: "100000000001",
    amount: Money.fromMajor("10"),
    originalAmount: Money.fromMajor("10"),
  };

  it("is off by default", () => {
    const provider = createUblProvider(config());
    expect(provider.capabilities).toEqual({
      hostedCheckout: true,
      walletPayment: false,
      statusCheck: false,
      refund: false,
    });
    expect(provider.refund).toBeUndefined();
    expect(provider.getStatus).toBeUndefined();
  });

  it("sends one full refund when enabled", async () => {
    const { transactionId } = await checkout();
    const provider = createUblProvider(config({ refundsEnabled: true }));
    const result = await provider.refund?.({ ...input, providerTransactionId: transactionId });
    expect(provider.capabilities.refund).toBe(true);
    expect(result).toMatchObject({ provider: "ubl", status: "refunded", orderId: "ORD-1001" });
    expect(gateway.requests.at(-1)).toMatchObject({
      operation: "Refund",
      payload: { TransactionID: transactionId, Amount: "10.00", Currency: "PKR" },
    });
  });

  it("reports pending, and does not retry, when a refund gets no answer", async () => {
    const provider = createUblProvider(config({ refundsEnabled: true }));
    gateway.setOutcome("timeout");
    const before = gateway.requests.length;
    expect(await provider.refund?.(input)).toMatchObject({ status: "pending" });
    expect(gateway.requests).toHaveLength(before + 1);
  });

  it("refuses partial refunds and missing references", async () => {
    const provider = createUblProvider(config({ refundsEnabled: true }));
    await expect(
      provider.refund?.({ ...input, amount: Money.fromMajor("5") }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
    await expect(
      provider.refund?.({ ...input, providerTransactionId: undefined }),
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });
  });
});

describe("UBL configuration", () => {
  it("needs a production URL from the merchant", () => {
    expect(() =>
      createUblProvider(config({ environment: "production", baseUrl: undefined })),
    ).toThrow(expect.objectContaining({ code: "CONFIG_ERROR" }) as Error);
  });

  it("needs credentials", () => {
    expect(() => createUblProvider(config({ password: "" }))).toThrow(
      expect.objectContaining({ code: "CONFIG_ERROR" }) as Error,
    );
  });
});

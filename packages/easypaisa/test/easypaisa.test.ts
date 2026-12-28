import { generateKeyPairSync, verify } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Money } from "@paisakit/core";
import { createEasypaisaProvider, type EasypaisaConfig } from "@paisakit/easypaisa";
import {
  createMockEasypaisaGateway,
  type MockEasypaisaGateway,
  type MockEasypaisaOutcome,
} from "@paisakit/testing";

const pair = (modulusLength = 2048) =>
  generateKeyPairSync("rsa", {
    modulusLength,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });

const merchant = pair();
let gateway: MockEasypaisaGateway;

beforeAll(async () => {
  gateway = await createMockEasypaisaGateway({
    merchantPublicKey: merchant.publicKey,
    userName: "test-user",
    password: "test-password-not-real",
  });
});

afterAll(async () => {
  await gateway.close();
});

beforeEach(() => gateway.setOutcome("success"));

const config = (extra: Partial<EasypaisaConfig> = {}): EasypaisaConfig => ({
  storeId: "1001",
  userName: "test-user",
  password: "test-password-not-real",
  accountNumber: "100000001",
  privateKey: merchant.privateKey,
  easypaisaPublicKey: gateway.publicKey,
  baseUrl: gateway.url,
  timeoutMs: 300,
  ...extra,
});

const order = (orderId: string) => ({
  orderId,
  amount: Money.fromMajor("1234.50"),
  mobile: "03000000000",
  email: "buyer@shop.example",
});

async function pay(orderId: string, outcome: MockEasypaisaOutcome = "success") {
  gateway.setOutcome(outcome);
  const result = await createEasypaisaProvider(config()).payWithWallet?.(order(orderId));
  return result;
}

async function status(orderId: string, outcome: MockEasypaisaOutcome = "success") {
  await pay(orderId);
  gateway.setOutcome(outcome);
  return createEasypaisaProvider(config()).getStatus?.({ orderId });
}

describe("Easypaisa settings", () => {
  it.each(["storeId", "userName", "password", "accountNumber"] as const)("needs %s", (name) => {
    expect(() => createEasypaisaProvider(config({ [name]: " " }))).toThrowError(
      expect.objectContaining({ code: "CONFIG_ERROR" }),
    );
  });

  it.each([
    ["a private key that is not a key", { privateKey: "nonsense" }],
    ["a public key that is not a key", { easypaisaPublicKey: "nonsense" }],
    ["a key shorter than 2048 bits", { privateKey: pair(1024).privateKey }],
  ])("refuses %s", (_, extra) => {
    expect(() => createEasypaisaProvider(config(extra))).toThrowError(
      expect.objectContaining({ code: "CONFIG_ERROR" }),
    );
  });

  it("needs the server address in production", () => {
    const production = config({ environment: "production" });
    delete production.baseUrl;
    expect(() => createEasypaisaProvider(production)).toThrowError(
      expect.objectContaining({ code: "CONFIG_ERROR" }),
    );
  });

  it("supports wallet payment and status check only", async () => {
    const provider = createEasypaisaProvider(config());
    expect(provider.capabilities).toEqual({
      hostedCheckout: false,
      walletPayment: true,
      statusCheck: true,
      refund: false,
    });
    expect(provider.refund).toBeUndefined();
    const unsupported = expect.objectContaining({ code: "UNSUPPORTED_OPERATION" });
    await expect(
      provider.createCheckout({ ...order("ORD-0"), returnUrl: "https://shop.example/r" }),
    ).rejects.toThrowError(unsupported);
    await expect(
      provider.verifyCallback({ method: "POST", headers: {}, query: {}, rawBody: "", body: {} }),
    ).rejects.toThrowError(unsupported);
  });
});

describe("Easypaisa wallet payment", () => {
  it("sends a signed request and reports pending until the status check says paid", async () => {
    const result = await pay("ORD-1001");
    expect(result).toMatchObject({
      provider: "easypaisa",
      orderId: "ORD-1001",
      status: "pending",
      providerCode: "0000",
    });
    expect(result?.providerTransactionId).toBeTruthy();
    const sent = gateway.requests.at(-1);
    expect(sent?.path).toBe("/initiate-ma-transaction");
    const vectors = JSON.parse(
      readFileSync(
        fileURLToPath(
          new URL("../../../spec/providers/easypaisa/vectors/signature.json", import.meta.url),
        ),
        "utf8",
      ),
    ) as { vectors: { id: string; expected: { message: string } }[] };
    const message = vectors.vectors.find((v) => v.id === "wallet-request")?.expected.message ?? "";
    const signature = (JSON.parse(sent?.rawBody ?? "{}") as { signature: string }).signature;
    expect(sent?.rawBody).toBe(`{"request":${message},"signature":"${signature}"}`);
    expect(
      verify("sha256", Buffer.from(message), merchant.publicKey, Buffer.from(signature, "base64")),
    ).toBe(true);
  });

  it.each([
    ["a mobile number that is not 11 digits", { mobile: "0300000000" }],
    ["a missing email", { email: "" }],
    ["a zero amount", { amount: Money.fromMajor("0") }],
    ["an empty order id", { orderId: "  " }],
  ])("sends nothing for %s", async (_, extra) => {
    const before = gateway.requests.length;
    const provider = createEasypaisaProvider(config());
    await expect(provider.payWithWallet?.({ ...order("ORD-2"), ...extra })).rejects.toThrowError(
      expect.objectContaining({ code: "VALIDATION_ERROR" }),
    );
    expect(gateway.requests.length).toBe(before);
  });

  it.each([
    ["low_balance", "failed"],
    ["no_account", "failed"],
    ["system_error", "pending"],
    ["timeout", "pending"],
    ["server_error", "pending"],
    ["unsigned", "pending"],
  ] as const)("reports %s as %s after sending once", async (outcome, expected) => {
    const before = gateway.requests.length;
    const result = await pay(`ORD-${outcome}`, outcome);
    expect(result?.status).toBe(expected);
    expect(gateway.requests.length).toBe(before + 1);
  });

  it("raises a store or account setting problem as an error", async () => {
    await expect(pay("ORD-3", "invalid_store")).rejects.toThrowError(
      expect.objectContaining({ code: "PROVIDER_ERROR", details: { providerCode: "0006" } }),
    );
  });

  it.each(["bad_signature", "wrong_order"] as const)("rejects a reply with %s", async (outcome) => {
    await expect(pay("ORD-4", outcome)).rejects.toThrowError(
      expect.objectContaining({ code: "SIGNATURE_INVALID" }),
    );
  });
});

describe("Easypaisa status check", () => {
  it.each(["success", "wrapped", "spaced"] as const)("confirms a paid order (%s)", async (o) => {
    const result = await status(`ORD-S-${o}`, o);
    expect(result).toMatchObject({ status: "paid", verified: true, providerCode: "0000" });
    expect(result?.amount?.toDecimalString()).toBe("1234.50");
    expect(gateway.requests.at(-1)?.request).toEqual({
      orderId: `ORD-S-${o}`,
      accountNum: "100000001",
      storeId: "1001",
    });
  });

  it.each(["not_paid", "unsigned", "timeout", "server_error", "system_error"] as const)(
    "reports pending for %s",
    async (outcome) => {
      const result = await status(`ORD-P-${outcome}`, outcome);
      expect(result?.status).toBe("pending");
    },
  );

  it("does not mark an unsigned reply as verified", async () => {
    expect(await status("ORD-U", "unsigned")).not.toHaveProperty("verified");
  });

  it("reports an order Easypaisa does not know as pending", async () => {
    const result = await createEasypaisaProvider(config()).getStatus?.({ orderId: "ORD-NONE" });
    expect(result).toMatchObject({ status: "pending", providerCode: "0003" });
  });

  it.each(["bad_signature", "wrong_order"] as const)("rejects a reply with %s", async (outcome) => {
    await expect(status(`ORD-R-${outcome}`, outcome)).rejects.toThrowError(
      expect.objectContaining({ code: "SIGNATURE_INVALID" }),
    );
  });

  it("raises wrong credentials as an error", async () => {
    const provider = createEasypaisaProvider(config({ password: "wrong-test-password" }));
    await expect(provider.getStatus?.({ orderId: "ORD-5" })).rejects.toThrowError(
      expect.objectContaining({ code: "PROVIDER_ERROR", details: { providerCode: "0010" } }),
    );
  });
});

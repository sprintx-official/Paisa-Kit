import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Money, type CallbackRequest } from "@paisakit/core";
import { createMockUblGateway, type MockUblGateway } from "@paisakit/testing";
import { createUblProvider } from "@paisakit/ubl";

let gateway: MockUblGateway;

beforeAll(async () => {
  gateway = await createMockUblGateway();
});

afterAll(async () => {
  await gateway.close();
});

beforeEach(() => gateway.setOutcome("success"));

const provider = () =>
  createUblProvider({
    customer: "Test Customer",
    userName: "test-user",
    password: "test-password-not-real",
    baseUrl: gateway.url,
    refundsEnabled: true,
  });

async function checkout() {
  const ubl = provider();
  const result = await ubl.createCheckout({
    orderId: "ORD-1",
    amount: Money.fromMajor("10"),
    returnUrl: "https://shop.example/return",
  });
  const returnUrl = new URL(String(gateway.requests.at(-1)?.payload["ReturnPath"]));
  const query = Object.fromEntries(returnUrl.searchParams);
  const transactionId = result.providerTransactionId ?? "";
  const request: CallbackRequest = {
    method: "POST",
    headers: {},
    query,
    rawBody: `TransactionID=${transactionId}`,
    body: { ...query, TransactionID: transactionId },
  };
  return { ubl, result, request, transactionId };
}

const refundInput = (providerTransactionId: string) => ({
  orderId: "ORD-1",
  providerTransactionId,
  amount: Money.fromMajor("10"),
  originalAmount: Money.fromMajor("10"),
});

describe("UBL result details", () => {
  it("gives the transaction id at checkout", async () => {
    const { result, transactionId } = await checkout();
    expect(transactionId).toBeTruthy();
    expect(result.redirect.fields?.["TransactionID"]).toBe(transactionId);
  });

  it("gives the approval code for a paid payment", async () => {
    const { ubl, request } = await checkout();
    expect(await ubl.verifyCallback(request)).toMatchObject({ approvalCode: "000000" });
  });

  it("gives the bank's reason for a declined payment", async () => {
    const { ubl, request } = await checkout();
    gateway.setOutcome("declined");
    const payment = await ubl.verifyCallback(request);
    expect(payment).toMatchObject({ providerCode: "51", message: "Not approved" });
    expect(payment.approvalCode).toBeUndefined();
  });

  it("gives the code and reason for a refused refund", async () => {
    const { ubl, transactionId } = await checkout();
    gateway.setOutcome("declined");
    expect(await ubl.refund?.(refundInput(transactionId))).toMatchObject({
      status: "failed",
      providerCode: "51",
      message: "Not approved",
    });
  });

  it("gives the approval code for a refund", async () => {
    const { ubl, transactionId } = await checkout();
    expect(await ubl.refund?.(refundInput(transactionId))).toMatchObject({
      status: "refunded",
      approvalCode: "000000",
    });
  });
});

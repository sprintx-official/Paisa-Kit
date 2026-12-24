import { Money, createCallbackHandler } from "@paisakit/core";
import { createMockUblGateway } from "@paisakit/testing";
import { createUblProvider } from "@paisakit/ubl";

const gateway = await createMockUblGateway();
const ubl = createUblProvider({
  customer: "demo",
  userName: "demo",
  password: "not-a-real-password",
  baseUrl: gateway.url,
});
const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => {
    process.stdout.write(`${payment.status}\n`);
  },
});

const checkout = await ubl.createCheckout({
  orderId: "ORD-1001",
  amount: Money.fromMajor("500.00"),
  returnUrl: "https://shop.example/payments/return",
});
gateway.setOutcome("declined");

const sent = gateway.requests[0]?.payload["ReturnPath"];
const returnUrl = new URL(String(sent));
await handle({
  method: "POST",
  headers: {
    "content-type": "application/x-www-form-urlencoded",
  },
  query: Object.fromEntries(returnUrl.searchParams),
  rawBody: `TransactionID=${checkout.providerTransactionId}`,
});

await gateway.close();

import { Money, createCallbackHandler } from "@paisakit/core";
import {
  createMockGateway,
  createMockProvider,
} from "@paisakit/testing";

const gateway = await createMockGateway();
const provider = createMockProvider({
  baseUrl: gateway.url,
  secret: gateway.secret,
});
const handle = createCallbackHandler({
  provider,
  onPayment: (payment) => {
    process.stdout.write(`${payment.status}\n`);
  },
});

await provider.createCheckout({
  orderId: "ORD-1001",
  amount: Money.fromMajor("500.00"),
  returnUrl: "https://shop.example/payments/return",
});
gateway.setScenario("ORD-1001", "failure");

const fields = gateway.callbackFields("ORD-1001");
await handle({
  method: "POST",
  headers: {
    "content-type": "application/x-www-form-urlencoded",
  },
  query: {},
  rawBody: new URLSearchParams(fields).toString(),
});

await gateway.close();

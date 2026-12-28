import { generateKeyPairSync } from "node:crypto";
import { Money } from "@paisakit/core";
import { createEasypaisaProvider } from "@paisakit/easypaisa";
import { createMockEasypaisaGateway } from "@paisakit/testing";

const keys = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const login = {
  userName: "demo",
  password: "not-a-real-password",
};
const gateway = await createMockEasypaisaGateway({
  ...login,
  merchantPublicKey: keys.publicKey,
});
const easypaisa = createEasypaisaProvider({
  ...login,
  storeId: "1001",
  accountNumber: "100000001",
  privateKey: keys.privateKey,
  easypaisaPublicKey: gateway.publicKey,
  baseUrl: gateway.url,
});

await easypaisa.payWithWallet?.({
  orderId: "ORD-1001",
  amount: Money.fromMajor("500.00"),
  mobile: "03000000000",
  email: "buyer@shop.example",
});
gateway.setOutcome("not_paid");
const result = await easypaisa.getStatus?.({
  orderId: "ORD-1001",
});
process.stdout.write(`${result?.status}\n`);

await gateway.close();

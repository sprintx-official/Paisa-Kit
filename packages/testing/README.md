# @paisakit/testing

Local mock payment gateways for testing a PaisaKit integration without a real merchant account. Unofficial: not affiliated with or endorsed by any provider. For tests and CI only, never for production.

```
npm install --save-dev @paisakit/testing
```

## What is in it

| Export                                    | What it does                                       |
| ----------------------------------------- | -------------------------------------------------- |
| `createMockGateway`, `createMockProvider` | A reference provider and the gateway it talks to   |
| `createMockUblGateway`                    | Stands in for UBL, for use with `@paisakit/ubl`    |
| `createMockEasypaisaGateway`              | Stands in for Easypaisa, for `@paisakit/easypaisa` |

The mock gateways follow how PaisaKit reads each provider. Passing against them does not replace a test in the provider's own sandbox.

## Example

```ts
import { Money } from "@paisakit/core";
import { createMockGateway, createMockProvider } from "@paisakit/testing";

const gateway = await createMockGateway();
const provider = createMockProvider({ baseUrl: gateway.url, secret: gateway.secret });

const payment = await provider.payWithWallet({
  orderId: "ORD-1001",
  amount: Money.fromMajor("500.00"),
  mobile: "03000000000",
});

payment.status;

await gateway.close();
```

`gateway.setDefaultScenario` changes the outcome to `failure`, `cancel`, `timeout`, `tampered_hash` or `duplicate_callback`. The default is `success`.

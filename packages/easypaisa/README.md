# @paisakit/easypaisa

Unofficial PaisaKit provider for Easypaisa mobile account payments. Not affiliated with or endorsed by Easypaisa. It runs on your server with your own merchant account.

Not yet tried against Easypaisa's sandbox. It is tested against a local mock gateway only. It is not released to npm until that test passes.

| Feature         | Supported |
| --------------- | --------- |
| Wallet payment  | Yes       |
| Status check    | Yes       |
| Hosted checkout | Not yet   |
| Refund          | No        |

## Setup

### 1. Get your details from Easypaisa

You need a store id, an API user name and password, and your merchant account number. For production you also need the API address.

### 2. Make and exchange keys

Create an RSA key pair of 2048 bits or more:

```sh
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out easypaisa-private.pem
openssl pkey -in easypaisa-private.pem -pubout -out easypaisa-public.pem
```

Upload the public key in the merchant portal under Account Settings, Public Key Configuration. Download Easypaisa's public key from the same page. Keep your private key on the server and out of your code repository.

### 3. Create the provider

```ts
import { createEasypaisaProvider } from "@paisakit/easypaisa";

const easypaisa = createEasypaisaProvider({
  storeId: process.env.EASYPAISA_STORE_ID ?? "",
  userName: process.env.EASYPAISA_USERNAME ?? "",
  password: process.env.EASYPAISA_PASSWORD ?? "",
  accountNumber: process.env.EASYPAISA_ACCOUNT_NUMBER ?? "",
  privateKey: process.env.EASYPAISA_PRIVATE_KEY ?? "",
  easypaisaPublicKey: process.env.EASYPAISA_PUBLIC_KEY ?? "",
});
```

### 4. Ask for a payment

```ts
import { Money } from "@paisakit/core";

const started = await easypaisa.payWithWallet?.({
  orderId: "ORD-1001",
  amount: Money.fromMajor("500.00"),
  mobile: "03000000000",
  email: "buyer@shop.example",
});
```

`started.status` is `pending` or `failed`, never `paid`.

### 5. Confirm it

```ts
const result = await easypaisa.getStatus?.({ orderId: "ORD-1001" });
const amount = Money.fromMajor("500.00");

if (result?.status === "paid" && result.amount?.equals(amount)) {
  await markPaid("ORD-1001");
}
```

Compare the amount with your order, as shown. Check again later while the status is `pending`.

### 6. Go live

Set `environment: "production"` and the `baseUrl` from Easypaisa.

## API reference

### `createEasypaisaProvider(config)`

| Field                | Required      | Meaning                             |
| -------------------- | ------------- | ----------------------------------- |
| `storeId`            | Yes           | Your store id                       |
| `userName`           | Yes           | API user name                       |
| `password`           | Yes           | API password                        |
| `accountNumber`      | Yes           | Merchant account number             |
| `privateKey`         | Yes           | Your RSA private key, PEM           |
| `easypaisaPublicKey` | Yes           | Easypaisa's public key, PEM         |
| `environment`        | No            | `sandbox` (default) or `production` |
| `baseUrl`            | In production | API base address                    |
| `timeoutMs`          | No            | Per request, 30 seconds by default  |
| `logger`             | No            | A PaisaKit logger                   |

### Results

| Status    | When                                                                                |
| --------- | ----------------------------------------------------------------------------------- |
| `paid`    | The status check returned a signed reply saying `PAID`                              |
| `failed`  | The wallet request was refused for low balance (`0013`) or unknown account (`0014`) |
| `pending` | Everything else: waiting, timeout, system error, unknown status or unsigned reply   |

`providerCode` and `message` carry Easypaisa's answer. `createCheckout` and `verifyCallback` reject with `UNSUPPORTED_OPERATION`.

### Errors

A `PaisaKitError` with:

- `CONFIG_ERROR`: a setting or key is missing or unusable.
- `VALIDATION_ERROR`: the input is wrong. Nothing was sent.
- `PROVIDER_ERROR`: Easypaisa refused the credentials, store or signature setup. `details.providerCode` says why.
- `SIGNATURE_INVALID`: a reply had a wrong signature or was for another order. The outcome is unknown, so run the status check before doing anything else.

## Rules to follow

- Never send the same payment again because it is `pending`. Check its status.
- Use a new order id for every new payment attempt.

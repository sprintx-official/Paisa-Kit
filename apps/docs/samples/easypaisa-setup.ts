import { createEasypaisaProvider } from "@paisakit/easypaisa";

export const easypaisa = createEasypaisaProvider({
  storeId: process.env["EASYPAISA_STORE_ID"] ?? "",
  userName: process.env["EASYPAISA_USERNAME"] ?? "",
  password: process.env["EASYPAISA_PASSWORD"] ?? "",
  accountNumber: process.env["EASYPAISA_ACCOUNT_NUMBER"] ?? "",
  privateKey: process.env["EASYPAISA_PRIVATE_KEY"] ?? "",
  easypaisaPublicKey: process.env["EASYPAISA_PUBLIC_KEY"] ?? "",
});

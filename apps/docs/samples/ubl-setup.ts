import { createUblProvider } from "@paisakit/ubl";

export const ubl = createUblProvider({
  customer: process.env["UBL_CUSTOMER"] ?? "",
  userName: process.env["UBL_USERNAME"] ?? "",
  password: process.env["UBL_PASSWORD"] ?? "",
});

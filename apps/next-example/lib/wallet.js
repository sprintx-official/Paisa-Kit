import { Money, isPaisaKitError } from "@paisakit/core";
import { createEasypaisaProvider } from "@paisakit/easypaisa";

export const price = Money.fromMajor("10.00");

let cached;

export function easypaisa() {
  cached ??= createEasypaisaProvider({
    storeId: process.env.EASYPAISA_STORE_ID ?? "",
    userName: process.env.EASYPAISA_USERNAME ?? "",
    password: process.env.EASYPAISA_PASSWORD ?? "",
    accountNumber: process.env.EASYPAISA_ACCOUNT_NUMBER ?? "",
    privateKey: process.env.EASYPAISA_PRIVATE_KEY ?? "",
    easypaisaPublicKey: process.env.EASYPAISA_PUBLIC_KEY ?? "",
    ...(process.env.EASYPAISA_BASE_URL ? { baseUrl: process.env.EASYPAISA_BASE_URL } : {}),
  });
  return cached;
}

export function html(body) {
  return new Response(`<!doctype html>${body}`, {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

export function failure(error) {
  if (!isPaisaKitError(error)) throw error;
  return new Response(`${error.code}: ${error.message}`, { status: 400 });
}

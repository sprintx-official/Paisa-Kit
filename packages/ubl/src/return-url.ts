import { Money, PaisaKitError, hmac, safeEqual } from "@paisakit/core";

/** The order details carried on the return URL. */
export interface SignedOrder {
  orderId: string;
  amount: Money;
}

function sign(orderId: string, amount: string, password: string): string {
  return hmac("sha256", password, `pk_order=${orderId}&pk_amount=${amount}`, "hex-lower");
}

/**
 * Adds the order id, amount and signature to the return URL.
 * @param returnUrl - The merchant return URL.
 * @param order - The order id and amount.
 * @param password - The signing key.
 * @returns The signed URL.
 * @throws `VALIDATION_ERROR` when the URL is not absolute.
 */
export function signReturnUrl(returnUrl: string, order: SignedOrder, password: string): string {
  let url: URL;
  try {
    url = new URL(returnUrl);
  } catch {
    throw new PaisaKitError("VALIDATION_ERROR", "returnUrl must be an absolute URL");
  }
  const amount = order.amount.toDecimalString();
  url.searchParams.set("pk_order", order.orderId);
  url.searchParams.set("pk_amount", amount);
  url.searchParams.set("pk_sig", sign(order.orderId, amount, password));
  return url.toString();
}

/**
 * Reads the order from a return request after checking its signature.
 * @param query - The query fields of the request.
 * @param password - The signing key.
 * @returns The order id and amount.
 * @throws `SIGNATURE_INVALID` when the values were changed.
 */
export function readSignedOrder(query: Record<string, string>, password: string): SignedOrder {
  const orderId = query["pk_order"] ?? "";
  const amount = query["pk_amount"] ?? "";
  if (!safeEqual(sign(orderId, amount, password), query["pk_sig"] ?? "")) {
    throw new PaisaKitError("SIGNATURE_INVALID", "The return URL was changed or is not ours");
  }
  return { orderId, amount: Money.fromMajor(amount) };
}

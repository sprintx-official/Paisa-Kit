import type { CallbackResponse } from "./callback.js";
import { PaisaKitError } from "./errors.js";
import type { RedirectInstruction } from "./types.js";

const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

/**
 * Turns a checkout redirect into the HTTP response that sends the customer to the payment page.
 * A GET page gets a 303 redirect. A POST page gets a small HTML form that submits itself, with a button for browsers without JavaScript.
 * @param redirect - The `redirect` from `createCheckout`.
 * @returns The status, headers and body to send to the customer's browser.
 * @throws `VALIDATION_ERROR` when the address is not http or https.
 */
export function checkoutResponse(redirect: RedirectInstruction): CallbackResponse {
  if (!/^https?:\/\//i.test(redirect.url)) {
    throw new PaisaKitError("VALIDATION_ERROR", "The payment page address must be http or https");
  }
  if (redirect.method === "GET") {
    return {
      status: 303,
      headers: { location: redirect.url, "cache-control": "no-store" },
      body: "",
    };
  }
  const inputs = Object.entries(redirect.fields ?? {})
    .map(
      ([name, value]) =>
        `<input type="hidden" name="${escapeHtml(name)}" value="${escapeHtml(value)}">`,
    )
    .join("");
  const body = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Redirecting to payment</title></head><body onload="document.forms[0].submit()"><form method="post" action="${escapeHtml(redirect.url)}">${inputs}<noscript><p>Continue to the payment page.</p><button type="submit">Continue</button></noscript></form></body></html>`;
  return {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    body,
  };
}

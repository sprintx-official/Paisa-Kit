import { checkoutResponse, type CallbackHandler, type CallbackResponse } from "@paisakit/core";
import type { RedirectInstruction } from "@paisakit/core";
import type { RequestHandler, Response } from "express";
import { readBody } from "./read-body.js";

/** Options for paymentReturn. */
export interface PaymentReturnOptions {
  /** The largest request body accepted, in bytes. 100000 when not set. */
  limitBytes?: number;
}

function send(res: Response, response: CallbackResponse): void {
  res.status(response.status).set(response.headers).end(response.body);
}

/**
 * Creates the route that receives the provider's callback or the returning customer.
 * It works with or without Express body parsers. When a parser has already read the body, the text is rebuilt from the parsed values, so register this route before the parsers if a provider signs the raw body.
 * @param handle - The handler from `createCallbackHandler`.
 * @param options - Optional body size limit.
 * @returns An Express request handler. Mount it with `app.all(path, ...)`.
 */
export function paymentReturn(
  handle: CallbackHandler,
  options: PaymentReturnOptions = {},
): RequestHandler {
  const limit = options.limitBytes ?? 100_000;
  return (req, res, next) => {
    void (async () => {
      const rawBody = await readBody(req, limit);
      if (rawBody === undefined) {
        res.status(413).end();
        return;
      }
      const url = new URL(req.originalUrl, "http://localhost");
      send(
        res,
        await handle({
          method: req.method,
          headers: req.headers,
          query: Object.fromEntries(url.searchParams),
          rawBody,
        }),
      );
    })().catch(next);
  };
}

/**
 * Sends the customer to the payment page after `createCheckout`.
 * @param res - The Express response of your checkout route.
 * @param redirect - The `redirect` from the checkout result.
 */
export function sendToPayment(res: Response, redirect: RedirectInstruction): void {
  send(res, checkoutResponse(redirect));
}

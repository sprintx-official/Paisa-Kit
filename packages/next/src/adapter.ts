import {
  checkoutResponse,
  type CallbackHandler,
  type CallbackResponse,
  type RedirectInstruction,
} from "@paisakit/core";

/** Options for paymentReturn. */
export interface PaymentReturnOptions {
  /** The largest request body accepted, in bytes. 100000 when not set. */
  limitBytes?: number;
}

async function readBody(request: Request, limit: number): Promise<string | undefined> {
  if (!request.body) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of request.body as unknown as AsyncIterable<Uint8Array>) {
    size += chunk.length;
    if (size <= limit) chunks.push(chunk);
  }
  return size > limit ? undefined : Buffer.concat(chunks).toString("utf8");
}

const toResponse = (response: CallbackResponse): Response =>
  new Response(response.body || null, { status: response.status, headers: response.headers });

/**
 * Creates the App Router route handler that receives the provider's callback or the returning customer.
 * Export it for both methods: `export const GET = route; export const POST = route;`.
 * @param handle - The handler from `createCallbackHandler`.
 * @param options - Optional body size limit.
 * @returns A route handler taking a web `Request`.
 */
export function paymentReturn(
  handle: CallbackHandler,
  options: PaymentReturnOptions = {},
): (request: Request) => Promise<Response> {
  const limit = options.limitBytes ?? 100_000;
  return async (request) => {
    const rawBody = await readBody(request, limit);
    if (rawBody === undefined) return new Response(null, { status: 413 });
    return toResponse(
      await handle({
        method: request.method,
        headers: Object.fromEntries(request.headers),
        query: Object.fromEntries(new URL(request.url).searchParams),
        rawBody,
      }),
    );
  };
}

/**
 * Sends the customer to the payment page after `createCheckout`.
 * @param redirect - The `redirect` from the checkout result.
 * @returns The response to return from your checkout route handler.
 */
export function sendToPayment(redirect: RedirectInstruction): Response {
  return toResponse(checkoutResponse(redirect));
}

import { PaisaKitError } from "@paisakit/core";
import type { ResolvedConfig } from "./config.js";
import { readReply, signedBody, type Reply } from "./signed-message.js";

const SETUP_CODES = new Set(["0002", "0005", "0006", "0007", "0008", "0010", "0023", "0024"]);

/** A reply with its response code. */
export interface Answer extends Reply {
  code: string;
}

/**
 * Sends one signed request, once.
 * @param config - The validated settings.
 * @param path - The operation path.
 * @param request - The request fields, in order.
 * @returns The answer, or undefined when the outcome is unknown.
 * @throws `PROVIDER_ERROR` when Easypaisa refuses the account or request setup, and `SIGNATURE_INVALID` for a reply with a wrong signature.
 */
export async function callGateway(
  config: ResolvedConfig,
  path: "initiate-ma-transaction" | "inquire-transaction",
  request: Record<string, string>,
): Promise<Answer | undefined> {
  const result = await config.http.request({
    method: "POST",
    url: `${config.baseUrl}/${path}`,
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      credentials: config.credentials,
    },
    body: signedBody(request, config.privateKey),
  });
  if (result.outcome === "pending" || !result.ok) return undefined;
  const reply = readReply(result.body, config.publicKey);
  const code = reply?.fields["responseCode"];
  if (!reply || typeof code !== "string") return undefined;
  if (SETUP_CODES.has(code)) {
    throw new PaisaKitError("PROVIDER_ERROR", "Easypaisa refused the request setup", {
      details: { providerCode: code },
    });
  }
  return { ...reply, code };
}

/**
 * Makes sure a successful reply is about the order and store that were asked for.
 * @param config - The validated settings.
 * @param answer - The gateway answer.
 * @param orderId - The merchant order id that was sent.
 * @throws `SIGNATURE_INVALID` when the reply is about something else.
 */
export function assertSameOrder(config: ResolvedConfig, answer: Answer, orderId: string): void {
  const { fields } = answer;
  if (fields["orderId"] !== orderId || String(fields["storeId"]) !== config.storeId) {
    throw new PaisaKitError("SIGNATURE_INVALID", "The Easypaisa reply is for a different order");
  }
}

/**
 * Reads Easypaisa's description of the result.
 * @param answer - The gateway answer.
 * @returns The message, when the reply has one.
 */
export function details(answer: Answer): { providerCode: string; message?: string } {
  const message = answer.fields["responseDesc"];
  return {
    providerCode: answer.code,
    ...(typeof message === "string" && message ? { message } : {}),
  };
}

import { PaisaKitError, type Money, type PaymentStatus } from "@paisakit/core";
import type { ResolvedConfig } from "./config.js";

/** The part of a gateway response the provider reads. */
export interface UblAnswer {
  code: string;
  fields: Record<string, unknown>;
}

const PENDING_CODES = new Set(["0", "58", "62", "118", "121", "199", "200", "210", "999"]);
const CANCELLED_CODES = new Set(["112", "6824"]);

/**
 * Maps a response code to a payment status.
 * @param code - The gateway response code.
 * @returns `paid` for `0`, `cancelled` when the customer cancelled, `pending` for unclear codes, otherwise `failed`.
 */
export function statusOf(code: string): PaymentStatus {
  if (code === "0") return "paid";
  const plain = code.replace(/^0+(?=\d)/, "");
  if (CANCELLED_CODES.has(plain)) return "cancelled";
  return PENDING_CODES.has(plain) ? "pending" : "failed";
}

/**
 * Sends one operation to the gateway, once.
 * @param config - The validated settings.
 * @param operation - The root key of the request.
 * @param payload - The fields, without credentials.
 * @returns The answer, or undefined when the outcome is unknown.
 */
export async function callGateway(
  config: ResolvedConfig,
  operation: "Registration" | "Finalization" | "Refund",
  payload: Record<string, string>,
): Promise<UblAnswer | undefined> {
  const result = await config.http.request({
    method: "POST",
    url: config.baseUrl,
    headers: { accept: "application/json" },
    json: {
      [operation]: {
        ...payload,
        Customer: config.customer,
        UserName: config.userName,
        Password: config.password,
      },
    },
  });
  if (result.outcome === "pending" || !result.ok) return undefined;
  try {
    const { Transaction } = JSON.parse(result.body) as { Transaction?: Record<string, unknown> };
    const code = Transaction?.["ResponseCode"];
    if (!Transaction || (typeof code !== "string" && typeof code !== "number")) return undefined;
    return { code: String(code), fields: Transaction };
  } catch {
    return undefined;
  }
}

/**
 * Compares an amount reported by the gateway, which may have extra trailing zeros.
 * @param reported - The `Amount` object from the response.
 * @param expected - The amount of the order.
 * @returns True when they are equal.
 */
export function sameAmount(reported: unknown, expected: Money): boolean {
  const value = (reported as { Value?: unknown } | undefined)?.Value;
  if (typeof value !== "string" && typeof value !== "number") return false;
  const trimmed = String(value).replace(/(\.\d\d)0+$/, "$1");
  const [whole = "", fraction = ""] = trimmed.split(".");
  return `${whole}.${fraction.padEnd(2, "0")}` === expected.toDecimalString();
}

/**
 * Checks an order id against the gateway limit.
 * @param orderId - The merchant order id.
 * @throws `VALIDATION_ERROR` when it is longer than 16 characters or not printable.
 */
export function assertOrderId(orderId: string): void {
  if (!/^[\x21-\x7e]([\x20-\x7e]{0,14}[\x21-\x7e])?$/.test(orderId)) {
    throw new PaisaKitError("VALIDATION_ERROR", "UBL order ids are 1 to 16 printable characters");
  }
}

/**
 * Reads the bank's description and approval code from a response.
 * @param answer - The gateway answer.
 * @returns Only the fields the response has.
 */
export function details(answer: UblAnswer): { message?: string; approvalCode?: string } {
  const message = answer.fields["ResponseDescription"];
  const approvalCode = answer.fields["ApprovalCode"];
  return {
    ...(typeof message === "string" && message ? { message } : {}),
    ...(answer.code === "0" && typeof approvalCode === "string" && approvalCode
      ? { approvalCode }
      : {}),
  };
}

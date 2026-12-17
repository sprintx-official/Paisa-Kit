import { PaisaKitError } from "./errors.js";
import { noopLogger, type Logger } from "./logger.js";
import type { CallbackInput, CallbackRequest, PaymentProvider, VerifiedPayment } from "./types.js";

/**
 * The shared callback handler. The Express, Next.js and NestJS adapters only translate
 * their request into `CallbackInput` and the result back into a response; all the
 * rules live here.
 *
 * Rules:
 * - The app's `onPayment` runs only for a result the provider module has verified
 *   (`provider.verifyCallback`). Nothing in the raw request is trusted.
 * - A bad signature gets 400 and `onPayment` is never called.
 * - The same verified event is delivered to `onPayment` once. A repeat gets 200
 *   without calling it again.
 * - If `onPayment` throws, the event is released and the handler answers 500, so the
 *   provider can deliver it again.
 * - Nothing from the request body is written to logs.
 */

export interface CallbackResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

/** Remembers which events were already handled. Use a shared store if you run several servers. */
export interface CallbackDedupeStore {
  /** Returns true if this caller now owns the key, false if it was already claimed. */
  claim(key: string): Promise<boolean> | boolean;
  /** Frees a key so the event can be handled again (used when the app handler failed). */
  release(key: string): Promise<void> | void;
}

/** In-memory store. Fine for one process; use your own store for many. */
export class MemoryDedupeStore implements CallbackDedupeStore {
  readonly #seen = new Map<string, number>();
  readonly #ttlMs: number;
  readonly #max: number;

  constructor(options: { ttlMs?: number; maxEntries?: number } = {}) {
    this.#ttlMs = options.ttlMs ?? 24 * 60 * 60 * 1000;
    this.#max = options.maxEntries ?? 10_000;
  }

  claim(key: string): boolean {
    const now = Date.now();
    const expires = this.#seen.get(key);
    if (expires !== undefined && expires > now) return false;
    if (this.#seen.size >= this.#max) {
      for (const [k, exp] of this.#seen) {
        if (exp <= now) this.#seen.delete(k);
      }
      if (this.#seen.size >= this.#max) {
        const oldest = this.#seen.keys().next();
        if (!oldest.done) this.#seen.delete(oldest.value);
      }
    }
    this.#seen.set(key, now + this.#ttlMs);
    return true;
  }

  release(key: string): void {
    this.#seen.delete(key);
  }
}

export interface CallbackHandlerOptions {
  provider: PaymentProvider;
  /**
   * Called once per verified event. Check `payment.status === "paid"` before
   * marking an order paid. Other statuses (pending, failed, cancelled) arrive here too.
   */
  onPayment: (payment: VerifiedPayment) => void | Promise<void>;
  store?: CallbackDedupeStore;
  logger?: Logger;
}

export type CallbackHandler = (input: CallbackInput) => Promise<CallbackResponse>;

const JSON_HEADERS = { "content-type": "application/json" };

function reply(status: number, state: string): CallbackResponse {
  return { status, headers: { ...JSON_HEADERS }, body: JSON.stringify({ status: state }) };
}

export function createCallbackHandler(options: CallbackHandlerOptions): CallbackHandler {
  const { provider, onPayment } = options;
  const store = options.store ?? new MemoryDedupeStore();
  const logger = options.logger ?? noopLogger;

  return async function handleCallback(input: CallbackInput): Promise<CallbackResponse> {
    const method = input.method.toUpperCase();
    if (method !== "GET" && method !== "POST") {
      return {
        ...reply(405, "method_not_allowed"),
        headers: { ...JSON_HEADERS, allow: "GET, POST" },
      };
    }

    let payment: VerifiedPayment;
    try {
      const request: CallbackRequest = { ...input, method, body: parseBody(input) };
      payment = await provider.verifyCallback(request);
    } catch (error) {
      if (error instanceof PaisaKitError && error.code === "SIGNATURE_INVALID") {
        logger.warn("callback rejected: bad signature", { provider: provider.id });
        return reply(400, "invalid");
      }
      if (error instanceof PaisaKitError && error.code === "VALIDATION_ERROR") {
        logger.warn("callback rejected: malformed", {
          provider: provider.id,
          message: error.message,
        });
        return reply(400, "invalid");
      }
      logger.error("callback verification failed", { provider: provider.id, error });
      return reply(500, "error");
    }

    // Defence in depth: a provider module must only return verified results.
    if ((payment as { verified?: unknown }).verified !== true) {
      logger.error("provider returned an unverified result", { provider: provider.id });
      return reply(500, "error");
    }

    const key = `${payment.provider}:${payment.orderId}:${payment.providerTransactionId ?? ""}:${payment.status}`;
    if (!(await store.claim(key))) {
      logger.info("duplicate callback ignored", {
        provider: payment.provider,
        orderId: payment.orderId,
      });
      return reply(200, "duplicate");
    }

    try {
      await onPayment(payment);
    } catch (error) {
      await store.release(key);
      logger.error("onPayment failed, provider may retry", { provider: payment.provider, error });
      return reply(500, "error");
    }
    return reply(200, "ok");
  };
}

function header(headers: CallbackInput["headers"], name: string): string {
  const value = headers[name] ?? headers[name.toLowerCase()];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/** Parses a form or JSON body into flat string fields. Query fields are used for GET callbacks. */
export function parseBody(input: CallbackInput): Record<string, string> {
  const fields: Record<string, string> = { ...input.query };
  const raw = input.rawBody.trim();
  if (!raw) return fields;

  const contentType = header(input.headers, "content-type").toLowerCase();
  if (contentType.includes("application/json") || (!contentType && raw.startsWith("{"))) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new PaisaKitError("VALIDATION_ERROR", "Callback body is not valid JSON");
    }
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
      throw new PaisaKitError("VALIDATION_ERROR", "Callback body must be a JSON object");
    }
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean")
        fields[k] = String(v);
    }
    return fields;
  }
  for (const [k, v] of new URLSearchParams(raw)) fields[k] = v;
  return fields;
}

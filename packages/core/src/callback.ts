import { PaisaKitError, isPaisaKitError } from "./errors.js";
import { noopLogger, type Logger } from "./logger.js";
import type { CallbackInput, CallbackRequest, PaymentProvider, VerifiedPayment } from "./types.js";

/** The HTTP response an adapter sends back to the provider. */
export interface CallbackResponse {
  status: number;
  headers: Record<string, string>;
  body: string;
}

/** Remembers which callback events were already handled. Provide a shared implementation when more than one server receives callbacks. */
export interface CallbackDedupeStore {
  /** Returns true if the caller now owns the key, false if it was already claimed. */
  claim(key: string): Promise<boolean> | boolean;
  /** Frees a key so the event can be handled again. */
  release(key: string): Promise<void> | void;
}

/** Options for MemoryDedupeStore. */
export interface MemoryDedupeStoreOptions {
  /** How long a key is remembered, in milliseconds. 24 hours when not set. */
  ttlMs?: number;
  /** The most keys kept. 10000 when not set. */
  maxEntries?: number;
}

/** In-memory duplicate store for a single process. */
export class MemoryDedupeStore implements CallbackDedupeStore {
  readonly #seen = new Map<string, number>();
  readonly #ttlMs: number;
  readonly #max: number;

  /**
   * Creates the store.
   * @param options - Expiry time and the most keys kept.
   */
  constructor(options: MemoryDedupeStoreOptions = {}) {
    this.#ttlMs = options.ttlMs ?? 24 * 60 * 60 * 1000;
    this.#max = options.maxEntries ?? 10_000;
  }

  /**
   * Claims a key unless it is already claimed and not expired.
   * @param key - The event key.
   * @returns True if the key was free and is now claimed.
   */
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

  /**
   * Frees a key.
   * @param key - The event key.
   */
  release(key: string): void {
    this.#seen.delete(key);
  }
}

/** Settings for createCallbackHandler. */
export interface CallbackHandlerOptions {
  provider: PaymentProvider;
  /** Called once per verified event. Check that `payment.status` is `paid` before marking an order paid; pending, failed and cancelled events arrive here too. */
  onPayment: (payment: VerifiedPayment) => void | Promise<void>;
  store?: CallbackDedupeStore;
  logger?: Logger;
  /**
   * Set this when the provider returns the customer's own browser to the callback URL. The handler then answers with a 303 redirect to the returned page instead of JSON. The argument is missing when the request was rejected or could not be handled.
   */
  redirectTo?: (payment?: VerifiedPayment) => string;
}

/** Handles one callback request from an adapter and returns the response to send. */
export type CallbackHandler = (input: CallbackInput) => Promise<CallbackResponse>;

const JSON_HEADERS = { "content-type": "application/json" };

function reply(status: number, state: string): CallbackResponse {
  return { status, headers: { ...JSON_HEADERS }, body: JSON.stringify({ status: state }) };
}

/**
 * Creates the shared callback handler used by the framework adapters.
 * The application's `onPayment` runs only for results the provider module verified. A bad signature gets 400, a repeated event is handled once, and a failing `onPayment` gets 500 so the provider delivers the event again.
 * @param options - The provider, the application's `onPayment`, and an optional duplicate store, logger and `redirectTo`.
 * @returns A function that takes the adapter's callback input and returns the response to send.
 */
export function createCallbackHandler(options: CallbackHandlerOptions): CallbackHandler {
  const { provider, onPayment, redirectTo } = options;
  const store = options.store ?? new MemoryDedupeStore();
  const logger = options.logger ?? noopLogger;

  function answer(status: number, state: string, payment?: VerifiedPayment): CallbackResponse {
    if (redirectTo) {
      try {
        return { status: 303, headers: { location: redirectTo(payment) }, body: "" };
      } catch (error) {
        logger.error("redirectTo failed", { provider: provider.id, error });
      }
    }
    return reply(status, state);
  }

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
      if (isPaisaKitError(error) && error.code === "SIGNATURE_INVALID") {
        logger.warn("callback rejected: bad signature", { provider: provider.id });
        return answer(400, "invalid");
      }
      if (isPaisaKitError(error) && error.code === "VALIDATION_ERROR") {
        logger.warn("callback rejected: malformed", {
          provider: provider.id,
          message: error.message,
        });
        return answer(400, "invalid");
      }
      logger.error("callback verification failed", { provider: provider.id, error });
      return answer(500, "error");
    }

    if ((payment as { verified?: unknown }).verified !== true) {
      logger.error("provider returned an unverified result", { provider: provider.id });
      return answer(500, "error");
    }

    const key = `${payment.provider}:${payment.orderId}:${payment.providerTransactionId ?? ""}:${payment.status}`;
    if (!(await store.claim(key))) {
      logger.info("duplicate callback ignored", {
        provider: payment.provider,
        orderId: payment.orderId,
      });
      return answer(200, "duplicate", payment);
    }

    try {
      await onPayment(payment);
    } catch (error) {
      await store.release(key);
      logger.error("onPayment failed, provider may retry", { provider: payment.provider, error });
      return answer(500, "error");
    }
    return answer(200, "ok", payment);
  };
}

function header(headers: CallbackInput["headers"], name: string): string {
  const value = headers[name] ?? headers[name.toLowerCase()];
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

/**
 * Reads the query string and a form or JSON body into flat string fields.
 * @param input - The callback input from the adapter.
 * @returns The top-level scalar fields as strings.
 * @throws `VALIDATION_ERROR` when a JSON body is invalid or is not an object.
 */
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

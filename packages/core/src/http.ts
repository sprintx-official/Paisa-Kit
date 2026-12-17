import { resolveEnvironment, type Environment } from "./env.js";
import { PaisaKitError } from "./errors.js";
import { noopLogger, type Logger } from "./logger.js";
import { redactString } from "./redact.js";

/**
 * Safe HTTP client for provider calls.
 *
 * - Certificate checking is always on. There is no option to turn it off, unknown
 *   options are rejected, and a process that disables it globally
 *   (NODE_TLS_REJECT_UNAUTHORIZED=0) makes every HTTPS request fail.
 * - Every request has a timeout. A timeout is not an error: it comes back as
 *   `{ outcome: "pending" }`, because the provider may have processed the request.
 * - There are no automatic retries. A charge or refund is never sent twice by the SDK.
 * - Redirects are not followed, so a request body is never replayed elsewhere.
 * - Plain HTTP is only allowed to loopback addresses in sandbox (for the mock gateway).
 */

export const DEFAULT_TIMEOUT_MS = 30_000;

const ALLOWED_OPTIONS = new Set(["environment", "timeoutMs", "userAgent", "headers", "logger"]);

export interface HttpClientOptions {
  environment?: Environment;
  /** Default timeout for each request. */
  timeoutMs?: number;
  userAgent?: string;
  /** Headers sent on every request. */
  headers?: Record<string, string>;
  logger?: Logger;
}

export interface HttpRequest {
  method: "GET" | "POST" | "PUT" | "DELETE";
  url: string;
  headers?: Record<string, string>;
  /** Sent as JSON. */
  json?: unknown;
  /** Sent as application/x-www-form-urlencoded. */
  form?: Record<string, string>;
  /** Sent as is. */
  body?: string;
  timeoutMs?: number;
}

export interface HttpResponse {
  outcome: "response";
  status: number;
  ok: boolean;
  headers: Record<string, string>;
  body: string;
}

/** The request may or may not have reached the provider. Treat the payment as pending. */
export interface HttpPending {
  outcome: "pending";
  reason: "timeout" | "network";
  message: string;
}

export type HttpResult = HttpResponse | HttpPending;

const TLS_CODE =
  /^(CERT_|UNABLE_TO_|DEPTH_ZERO_|SELF_SIGNED_|ERR_TLS_|ERR_SSL_|HOSTNAME_MISMATCH|EPROTO)/;

function causeChain(error: unknown): unknown[] {
  const chain: unknown[] = [];
  let current: unknown = error;
  while (current && chain.length < 5) {
    chain.push(current);
    current = (current as { cause?: unknown }).cause;
  }
  return chain;
}

function isLoopback(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, "");
  return host === "localhost" || host === "::1" || /^127(\.\d{1,3}){3}$/.test(host);
}

export class HttpClient {
  readonly #environment: Environment;
  readonly #timeoutMs: number;
  readonly #headers: Record<string, string>;
  readonly #logger: Logger;

  constructor(options: HttpClientOptions = {}) {
    for (const name of Object.keys(options)) {
      if (!ALLOWED_OPTIONS.has(name)) {
        throw new PaisaKitError(
          "CONFIG_ERROR",
          `Unknown HTTP option "${name}". Certificate checking cannot be changed or turned off.`,
        );
      }
    }
    this.#environment = resolveEnvironment(options.environment);
    const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new PaisaKitError("CONFIG_ERROR", "timeoutMs must be a positive number");
    }
    this.#timeoutMs = timeoutMs;
    this.#headers = {
      "user-agent": options.userAgent ?? "paisakit",
      ...lowerCaseKeys(options.headers ?? {}),
    };
    this.#logger = options.logger ?? noopLogger;
  }

  async request(request: HttpRequest): Promise<HttpResult> {
    const url = this.#checkUrl(request.url);
    const timeoutMs = request.timeoutMs ?? this.#timeoutMs;
    if (!Number.isFinite(timeoutMs) || timeoutMs <= 0) {
      throw new PaisaKitError("VALIDATION_ERROR", "timeoutMs must be a positive number");
    }

    const headers: Record<string, string> = {
      ...this.#headers,
      ...lowerCaseKeys(request.headers ?? {}),
    };
    let body: string | undefined = request.body;
    if (request.json !== undefined) {
      body = JSON.stringify(request.json);
      headers["content-type"] ??= "application/json";
    } else if (request.form) {
      body = new URLSearchParams(request.form).toString();
      headers["content-type"] ??= "application/x-www-form-urlencoded";
    }

    const started = Date.now();
    const safeUrl = redactString(`${url.origin}${url.pathname}`);
    try {
      // The timeout covers connecting, the response headers and reading the body.
      const signal = AbortSignal.timeout(timeoutMs);
      const init: RequestInit = { method: request.method, headers, redirect: "manual", signal };
      if (body !== undefined) init.body = body;
      const response = await fetch(url, init);
      const text = await response.text();
      this.#logger.debug("http response", {
        method: request.method,
        url: safeUrl,
        status: response.status,
        durationMs: Date.now() - started,
      });
      return {
        outcome: "response",
        status: response.status,
        ok: response.ok,
        headers: Object.fromEntries(response.headers.entries()),
        body: text,
      };
    } catch (error) {
      for (const link of causeChain(error)) {
        const code = (link as { code?: unknown }).code;
        if (typeof code === "string" && TLS_CODE.test(code)) {
          this.#logger.error("tls verification failed", { url: safeUrl, code });
          throw new PaisaKitError("TLS_ERROR", `TLS certificate verification failed (${code})`, {
            cause: error,
          });
        }
      }
      const name = (error as { name?: string } | null)?.name;
      const timedOut = name === "TimeoutError" || name === "AbortError";
      const reason = timedOut ? "timeout" : "network";
      this.#logger.warn("http result unknown, treating as pending", {
        method: request.method,
        url: safeUrl,
        reason,
        durationMs: Date.now() - started,
      });
      return {
        outcome: "pending",
        reason,
        message: timedOut
          ? `No answer within ${timeoutMs} ms`
          : `Connection problem: ${redactString(error instanceof Error ? error.message : String(error))}`,
      };
    }
  }

  #checkUrl(raw: string): URL {
    let url: URL;
    try {
      url = new URL(raw);
    } catch {
      throw new PaisaKitError("VALIDATION_ERROR", "Invalid URL");
    }
    if (url.protocol === "https:") {
      if (process.env["NODE_TLS_REJECT_UNAUTHORIZED"] === "0") {
        throw new PaisaKitError(
          "CONFIG_ERROR",
          "NODE_TLS_REJECT_UNAUTHORIZED=0 turns off certificate checking. PaisaKit refuses to send requests while it is set.",
        );
      }
      return url;
    }
    if (url.protocol === "http:" && this.#environment === "sandbox" && isLoopback(url.hostname)) {
      return url;
    }
    throw new PaisaKitError(
      "CONFIG_ERROR",
      "Only HTTPS URLs are allowed (plain HTTP is accepted only for loopback addresses in sandbox).",
    );
  }
}

function lowerCaseKeys(headers: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
}

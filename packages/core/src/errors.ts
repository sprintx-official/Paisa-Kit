/** Machine-readable reason for a PaisaKitError. */
export type PaisaKitErrorCode =
  /** Bad or missing configuration, including attempts to weaken security. */
  | "CONFIG_ERROR"
  /** Caller input is invalid, for example an amount or order id. */
  | "VALIDATION_ERROR"
  /** Transport failure that is known to be definite, not a pending result. */
  | "NETWORK_ERROR"
  /** Certificate or TLS verification failed. It is never bypassed. */
  | "TLS_ERROR"
  /** A callback or response signature did not match. */
  | "SIGNATURE_INVALID"
  /** The provider answered, but with an error we understand. */
  | "PROVIDER_ERROR"
  /** The provider does not support this operation. */
  | "UNSUPPORTED_OPERATION";

/** Extra information attached to a PaisaKitError. */
export interface PaisaKitErrorOptions {
  cause?: unknown;
  /** Safe, non-secret context. Never put keys, passwords or CNIC here. */
  details?: Record<string, unknown>;
}

const BRAND = Symbol.for("paisakit.error");

/** Error thrown by PaisaKit, with a stable `code` for programmatic handling. */
export class PaisaKitError extends Error {
  readonly code: PaisaKitErrorCode;
  readonly details: Record<string, unknown> | undefined;

  /**
   * Creates the error.
   * @param code - The machine-readable reason.
   * @param message - A human-readable message without secrets.
   * @param options - An optional cause and safe details.
   */
  constructor(code: PaisaKitErrorCode, message: string, options: PaisaKitErrorOptions = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    Object.defineProperty(this, BRAND, { value: true });
    this.name = "PaisaKitError";
    this.code = code;
    this.details = options.details;
  }

  /**
   * Serializes the error without its cause, so logging an error cannot leak the cause.
   * @returns The name, code, message and details.
   */
  toJSON(): {
    name: string;
    code: PaisaKitErrorCode;
    message: string;
    details?: Record<string, unknown>;
  } {
    return {
      name: this.name,
      code: this.code,
      message: this.message,
      ...(this.details ? { details: this.details } : {}),
    };
  }
}

/**
 * Tells whether a value is a PaisaKitError.
 * @param value - Any value.
 * @returns True when the value is a PaisaKitError.
 */
export function isPaisaKitError(value: unknown): value is PaisaKitError {
  return typeof value === "object" && value !== null && BRAND in value;
}

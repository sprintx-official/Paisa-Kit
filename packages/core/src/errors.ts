export type PaisaKitErrorCode =
  /** Bad or missing configuration (including attempts to weaken security). */
  | "CONFIG_ERROR"
  /** Caller input is invalid (amount, order id, ...). */
  | "VALIDATION_ERROR"
  /** Transport failure that is known to be definite (not a pending result). */
  | "NETWORK_ERROR"
  /** Certificate or TLS verification failed. Never bypassed. */
  | "TLS_ERROR"
  /** A callback or response signature did not match. */
  | "SIGNATURE_INVALID"
  /** The provider answered, but with an error we understand. */
  | "PROVIDER_ERROR"
  /** The provider does not support this operation. */
  | "UNSUPPORTED_OPERATION";

export interface PaisaKitErrorOptions {
  cause?: unknown;
  /** Safe, non-secret context. Never put keys, passwords or CNIC here. */
  details?: Record<string, unknown>;
}

export class PaisaKitError extends Error {
  readonly code: PaisaKitErrorCode;
  readonly details: Record<string, unknown> | undefined;

  constructor(code: PaisaKitErrorCode, message: string, options: PaisaKitErrorOptions = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = "PaisaKitError";
    this.code = code;
    this.details = options.details;
  }

  /** The cause is left out on purpose, so serializing an error cannot leak it. */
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

export function isPaisaKitError(value: unknown): value is PaisaKitError {
  return value instanceof PaisaKitError;
}

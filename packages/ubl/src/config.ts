import {
  HttpClient,
  PaisaKitError,
  resolveEnvironment,
  type Environment,
  type Logger,
} from "@paisakit/core";

/** Settings for the UBL provider. Credentials come from the bank and stay on your server. */
export interface UblConfig {
  /** The customer id the bank issued. */
  customer: string;
  /** The API user name the bank issued. */
  userName: string;
  /** The API password the bank issued. It also signs the return URL. */
  password: string;
  /** Sandbox when not set. */
  environment?: Environment;
  /** Gateway URL including the port. Required in production, where the bank supplies it. */
  baseUrl?: string;
  /** Store name, `0000` when not set. */
  store?: string;
  /** Terminal name, `0000` when not set. */
  terminal?: string;
  /** Set to true only after the bank has enabled refunds for your account. */
  refundsEnabled?: boolean;
  /** Timeout for each request in milliseconds. */
  timeoutMs?: number;
  logger?: Logger;
}

const SANDBOX_URL = "https://demo-ipg.ctdev.comtrust.ae:2443";

/** Validated settings used inside the provider. */
export interface ResolvedConfig {
  environment: Environment;
  baseUrl: string;
  customer: string;
  userName: string;
  password: string;
  store: string;
  terminal: string;
  http: HttpClient;
}

/**
 * Validates the settings and builds the HTTP client.
 * @param config - The settings given to the provider.
 * @returns The validated settings.
 * @throws `CONFIG_ERROR` when a credential or the production URL is missing.
 */
export function resolveConfig(config: UblConfig): ResolvedConfig {
  const environment = resolveEnvironment(config.environment);
  for (const name of ["customer", "userName", "password"] as const) {
    if (!config[name]?.trim()) {
      throw new PaisaKitError("CONFIG_ERROR", `UBL ${name} is required`);
    }
  }
  const baseUrl = config.baseUrl ?? (environment === "sandbox" ? SANDBOX_URL : "");
  if (!baseUrl) {
    throw new PaisaKitError("CONFIG_ERROR", "UBL baseUrl is required in production");
  }
  return {
    environment,
    baseUrl: baseUrl.replace(/\/+$/, ""),
    customer: config.customer,
    userName: config.userName,
    password: config.password,
    store: config.store ?? "0000",
    terminal: config.terminal ?? "0000",
    http: new HttpClient({
      environment,
      ...(config.timeoutMs === undefined ? {} : { timeoutMs: config.timeoutMs }),
      ...(config.logger ? { logger: config.logger } : {}),
    }),
  };
}

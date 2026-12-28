import { createPrivateKey, createPublicKey, type KeyObject } from "node:crypto";
import {
  HttpClient,
  PaisaKitError,
  resolveEnvironment,
  type Environment,
  type Logger,
} from "@paisakit/core";

/** Settings for the Easypaisa provider. Credentials and keys stay on your server. */
export interface EasypaisaConfig {
  /** The store id from your merchant account. */
  storeId: string;
  /** The API user name. */
  userName: string;
  /** The API password. */
  password: string;
  /** Your Easypaisa merchant account number, used by the status check. */
  accountNumber: string;
  /** Your RSA private key in PEM form, 2048 bits or more. Upload its public half in the merchant portal. */
  privateKey: string;
  /** Easypaisa's public key in PEM form, from the merchant portal. Replies are checked against it. */
  easypaisaPublicKey: string;
  /** Sandbox when not set. */
  environment?: Environment;
  /** API base URL. Required in production, where Easypaisa supplies it. */
  baseUrl?: string;
  /** Timeout for each request in milliseconds. */
  timeoutMs?: number;
  logger?: Logger;
}

const SANDBOX_URL = "https://easypaystg.easypaisa.com.pk/easypay-service/rest/v5";

/** Validated settings used inside the provider. */
export interface ResolvedConfig {
  baseUrl: string;
  storeId: string;
  accountNumber: string;
  credentials: string;
  privateKey: KeyObject;
  publicKey: KeyObject;
  http: HttpClient;
}

function rsaKey(name: string, read: () => KeyObject): KeyObject {
  let key: KeyObject | undefined;
  try {
    key = read();
  } catch {
    key = undefined;
  }
  const bits = key?.asymmetricKeyDetails?.modulusLength ?? 0;
  if (!key || key.asymmetricKeyType !== "rsa" || bits < 2048) {
    throw new PaisaKitError(
      "CONFIG_ERROR",
      `Easypaisa ${name} must be an RSA key in PEM form, 2048 bits or more`,
    );
  }
  return key;
}

/**
 * Validates the settings, reads the keys and builds the HTTP client.
 * @param config - The settings given to the provider.
 * @returns The validated settings.
 * @throws `CONFIG_ERROR` when a credential, a key or the production URL is missing or unusable.
 */
export function resolveConfig(config: EasypaisaConfig): ResolvedConfig {
  const environment = resolveEnvironment(config.environment);
  for (const name of ["storeId", "userName", "password", "accountNumber"] as const) {
    if (!config[name]?.trim()) {
      throw new PaisaKitError("CONFIG_ERROR", `Easypaisa ${name} is required`);
    }
  }
  const baseUrl = config.baseUrl ?? (environment === "sandbox" ? SANDBOX_URL : "");
  if (!baseUrl) {
    throw new PaisaKitError("CONFIG_ERROR", "Easypaisa baseUrl is required in production");
  }
  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    storeId: config.storeId,
    accountNumber: config.accountNumber,
    credentials: Buffer.from(`${config.userName}:${config.password}`, "utf8").toString("base64"),
    privateKey: rsaKey("privateKey", () => createPrivateKey(config.privateKey)),
    publicKey: rsaKey("easypaisaPublicKey", () => createPublicKey(config.easypaisaPublicKey)),
    http: new HttpClient({
      environment,
      ...(config.timeoutMs === undefined ? {} : { timeoutMs: config.timeoutMs }),
      ...(config.logger ? { logger: config.logger } : {}),
    }),
  };
}

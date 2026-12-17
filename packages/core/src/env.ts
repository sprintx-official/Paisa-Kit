import { PaisaKitError } from "./errors.js";

/** Whether the SDK talks to the provider's sandbox or production. Chosen by configuration only. */
export type Environment = "sandbox" | "production";

/**
 * Validates the configured environment.
 * @param value - The configured value, or undefined.
 * @returns The environment, sandbox when no value is given.
 * @throws `CONFIG_ERROR` when the value is neither sandbox nor production.
 */
export function resolveEnvironment(value: unknown): Environment {
  if (value === undefined) return "sandbox";
  if (value === "sandbox" || value === "production") return value;
  throw new PaisaKitError("CONFIG_ERROR", `environment must be "sandbox" or "production"`);
}

/**
 * Picks the value for the active environment, for example a base URL.
 * @param environment - The active environment.
 * @param values - One value per environment.
 * @returns The value for the active environment.
 */
export function selectByEnvironment<T>(
  environment: Environment,
  values: Record<Environment, T>,
): T {
  return values[environment];
}

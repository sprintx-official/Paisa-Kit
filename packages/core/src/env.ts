import { PaisaKitError } from "./errors.js";

/** FR-8: sandbox or production is chosen by configuration only. */
export type Environment = "sandbox" | "production";

/** Defaults to sandbox, so going live is always a deliberate choice. */
export function resolveEnvironment(value: unknown): Environment {
  if (value === undefined) return "sandbox";
  if (value === "sandbox" || value === "production") return value;
  throw new PaisaKitError("CONFIG_ERROR", `environment must be "sandbox" or "production"`);
}

export function selectByEnvironment<T>(
  environment: Environment,
  values: Record<Environment, T>,
): T {
  return values[environment];
}

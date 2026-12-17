export interface SigningRule {
  algorithm: string;
  key: string;
  encoding: string;
  signatureField?: string;
  message: {
    prefix?: string;
    suffix?: string;
    fields: "sorted" | string[];
    includeNames?: boolean;
    separator?: string;
    skipEmpty?: boolean;
    exclude?: string[];
  };
}

export interface SpecResult {
  provider: string;
  file?: string;
  id: string;
  ok: boolean;
  problems: string[];
}

export function buildMessage(
  rule: SigningRule,
  fields: Record<string, string>,
  secret: string,
): string;
export function computeSignature(
  rule: SigningRule,
  fields: Record<string, string>,
  secret: string,
): { message: string; signature: string };
export function parseAmount(input: string, exponent?: number): string;
export function formatDecimal(minor: string, exponent?: number): string;
export function runSpec(specDir: string): SpecResult[];

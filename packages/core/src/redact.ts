export const REDACTED = "[REDACTED]";

const SECRET_KEY =
  /(secret|passw|pwd|token|key|salt|hash|signature|authorization|credential|cookie|session)/i;
const PII_KEY = /(cnic|mobile|msisdn|phone)/i;

const CNIC_DASHED = /(?<!\d)\d{5}-\d{7}-\d(?!\d)/g;
const CNIC_PLAIN = /(?<!\d)\d{13}(?!\d)/g;
const MOBILE = /(?<!\d)(?:\+?92|0092|0)[-\s]?3\d{2}[-\s]?\d{7}(?!\d)/g;
const BEARER = /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]+/gi;
const NAMED_SECRET =
  /\b([\w.-]*(?:secret|passw|pwd|token|key|salt|hash|signature|authorization)[\w.-]*)(\s*[=:]\s*)("[^"]*"|'[^']*'|[^\s&,;]+)/gi;

/**
 * Replaces every digit except the last few with `*`, keeping separators.
 * @param value - The text holding the number.
 * @param keep - How many trailing digits stay visible, 4 by default.
 * @returns The masked text.
 */
export function maskDigits(value: string, keep = 4): string {
  const total = (value.match(/\d/g) ?? []).length;
  let seen = 0;
  return value.replace(/\d/g, (digit) => (++seen > total - keep ? digit : "*"));
}

/**
 * Hides secrets and personal data found inside free text: CNIC and mobile numbers, `name=value` secrets and bearer tokens.
 * @param text - Free text such as an error message or URL.
 * @returns The text with sensitive parts masked or replaced.
 */
export function redactString(text: string): string {
  return text
    .replace(BEARER, "$1 [REDACTED]")
    .replace(NAMED_SECRET, `$1$2${REDACTED}`)
    .replace(CNIC_DASHED, (m) => maskDigits(m))
    .replace(CNIC_PLAIN, (m) => maskDigits(m))
    .replace(MOBILE, (m) => maskDigits(m));
}

const MAX_DEPTH = 8;

function redactValue(
  value: unknown,
  key?: string,
  depth = 0,
  seen = new WeakSet<object>(),
): unknown {
  if (key !== undefined) {
    if (SECRET_KEY.test(key)) return REDACTED;
    if (PII_KEY.test(key)) {
      return typeof value === "string" || typeof value === "number"
        ? maskDigits(String(value))
        : REDACTED;
    }
  }
  if (value === null || value === undefined) return value;
  switch (typeof value) {
    case "string":
      return redactString(value);
    case "number":
    case "boolean":
      return value;
    case "bigint":
      return value.toString();
    case "function":
    case "symbol":
      return `[${typeof value}]`;
  }
  if (depth >= MAX_DEPTH) return "[Truncated]";
  const object = value as object;
  if (seen.has(object)) return "[Circular]";
  seen.add(object);
  try {
    if (object instanceof Error) {
      return {
        name: object.name,
        message: redactString(object.message),
        ...(object.stack ? { stack: redactString(object.stack) } : {}),
        ...("code" in object ? { code: redactValue((object as { code: unknown }).code) } : {}),
      };
    }
    if (typeof Buffer !== "undefined" && Buffer.isBuffer(object)) return "[Buffer]";
    if (object instanceof URLSearchParams) {
      return redactValue(Object.fromEntries(object), undefined, depth + 1, seen);
    }
    if (Array.isArray(object)) {
      return object.map((item) => redactValue(item, undefined, depth + 1, seen));
    }

    const withJson = object as { toJSON?: () => unknown };
    if (typeof withJson.toJSON === "function") {
      return redactValue(withJson.toJSON(), undefined, depth + 1, seen);
    }
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(object)) {
      out[k] = redactValue(v, k, depth + 1, seen);
    }
    return out;
  } finally {
    seen.delete(object);
  }
}

/**
 * Returns a deep, JSON-safe copy of a value with secrets and personal data removed, by field name and by content.
 * @param value - Any value, such as a log context.
 * @returns The redacted copy.
 */
export function redact(value: unknown): unknown {
  return redactValue(value);
}

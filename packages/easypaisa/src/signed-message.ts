import { sign, verify, type KeyObject } from "node:crypto";
import { PaisaKitError } from "@paisakit/core";

/** A reply from Easypaisa. `trusted` is true only when its signature was checked. */
export interface Reply {
  fields: Record<string, unknown>;
  trusted: boolean;
}

/**
 * Builds a request body. The signature covers exactly the text that is sent.
 * @param request - The request fields, in the order to send them.
 * @param privateKey - The merchant's private key.
 * @returns The JSON body with the request and its signature.
 */
export function signedBody(request: Record<string, string>, privateKey: KeyObject): string {
  const message = JSON.stringify(request);
  const signature = sign("sha256", Buffer.from(message, "utf8"), privateKey).toString("base64");
  return `{"request":${message},"signature":${JSON.stringify(signature)}}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function members(object: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let start = 1;
  let quoted = false;
  for (let i = 0; i < object.length; i += 1) {
    const char = object[i];
    if (quoted) {
      if (char === "\\") i += 1;
      else if (char === '"') quoted = false;
      continue;
    }
    if (char === '"') quoted = true;
    else if (char === "{" || char === "[") depth += 1;
    else if (char === "}" || char === "]") depth -= 1;
    if ((char === "," && depth === 1) || (char === "}" && depth === 0)) {
      found.push(object.slice(start, i));
      start = i + 1;
    }
  }
  return found;
}

function nameOf(member: string): string {
  return Object.keys(JSON.parse(`{${member}}`) as object)[0] ?? "";
}

function compact(json: string): string {
  return json.replace(/("(?:\\.|[^"\\])*")|\s+/g, "$1");
}

function signedText(body: string, wrapped: boolean): string {
  const all = members(body.trim());
  if (!wrapped) return `{${all.filter((m) => nameOf(m) !== "signature").join(",")}}`;
  const response = all.find((m) => nameOf(m) === "response") ?? "";
  return response.slice(response.indexOf(":") + 1).trim();
}

/**
 * Reads a reply and checks its signature against the exact text Easypaisa sent. The fields may be under `response` or at the top level.
 * @param body - The response body.
 * @param publicKey - Easypaisa's public key.
 * @returns The fields, or undefined when the body is not a JSON object.
 * @throws `SIGNATURE_INVALID` when a signature is present and does not match.
 */
export function readReply(body: string, publicKey: KeyObject): Reply | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return undefined;
  }
  if (!isRecord(parsed)) return undefined;
  const { signature, response, ...rest } = parsed;
  const wrapped = isRecord(response);
  const fields = wrapped ? response : rest;
  if (typeof signature !== "string" || !signature) return { fields, trusted: false };
  const text = signedText(body, wrapped);
  const given = Buffer.from(signature, "base64");
  const matches = [text, compact(text)].some((candidate) =>
    verify("sha256", Buffer.from(candidate, "utf8"), publicKey, given),
  );
  if (!matches) {
    throw new PaisaKitError("SIGNATURE_INVALID", "The Easypaisa reply signature does not match");
  }
  return { fields, trusted: true };
}

import type { Request } from "express";

type ParsedRequest = Request & { rawBody?: unknown };

function fromParsed(req: ParsedRequest): string {
  const raw = Buffer.isBuffer(req.rawBody) ? req.rawBody : (req.body as unknown);
  if (Buffer.isBuffer(raw)) return raw.toString("utf8");
  if (typeof raw === "string") return raw;
  if (raw === null || typeof raw !== "object" || !Object.keys(raw).length) return "";
  if (req.headers["content-type"]?.includes("application/json")) return JSON.stringify(raw);
  const fields = Object.entries(raw).filter((entry): entry is [string, string] => {
    return typeof entry[1] === "string";
  });
  return new URLSearchParams(fields).toString();
}

/**
 * Reads the request body as text, whether or not an Express parser already ran.
 * @param req - The Express request.
 * @param limit - The largest body accepted, in bytes.
 * @returns The body text, or undefined when it is larger than the limit.
 */
export async function readBody(req: ParsedRequest, limit: number): Promise<string | undefined> {
  if (req.readableEnded) {
    const parsed = fromParsed(req);
    return Buffer.byteLength(parsed) > limit ? undefined : parsed;
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size <= limit) chunks.push(chunk as Buffer);
  }
  return size > limit ? undefined : Buffer.concat(chunks).toString("utf8");
}

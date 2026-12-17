import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type HashAlgorithm = "sha256" | "sha512";
export type DigestEncoding = "hex-lower" | "hex-upper" | "base64";

function encode(digest: Buffer, encoding: DigestEncoding): string {
  switch (encoding) {
    case "hex-lower":
      return digest.toString("hex");
    case "hex-upper":
      return digest.toString("hex").toUpperCase();
    case "base64":
      return digest.toString("base64");
  }
}

export function hmac(
  algorithm: HashAlgorithm,
  key: string | Buffer,
  message: string,
  encoding: DigestEncoding = "hex-upper",
): string {
  return encode(createHmac(algorithm, key).update(message, "utf8").digest(), encoding);
}

export function hash(
  algorithm: HashAlgorithm,
  message: string,
  encoding: DigestEncoding = "hex-upper",
): string {
  return encode(createHash(algorithm).update(message, "utf8").digest(), encoding);
}

/**
 * Constant-time string comparison for signatures. Both sides are hashed first, so the
 * comparison takes the same time whatever their lengths, and never uses `===`.
 * Comparison is exact: normalize case before calling if a provider needs that.
 */
export function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a, "utf8").digest();
  const right = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(left, right);
}

import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/** Hash algorithms supported for signing. */
export type HashAlgorithm = "sha256" | "sha512";
/** How a digest is written as text. */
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

/**
 * Computes an HMAC.
 * @param algorithm - The hash algorithm.
 * @param key - The secret key.
 * @param message - The text to sign.
 * @param encoding - How to write the digest, upper-case hex by default.
 * @returns The encoded digest.
 */
export function hmac(
  algorithm: HashAlgorithm,
  key: string | Buffer,
  message: string,
  encoding: DigestEncoding = "hex-upper",
): string {
  return encode(createHmac(algorithm, key).update(message, "utf8").digest(), encoding);
}

/**
 * Computes a plain hash.
 * @param algorithm - The hash algorithm.
 * @param message - The text to hash.
 * @param encoding - How to write the digest, upper-case hex by default.
 * @returns The encoded digest.
 */
export function hash(
  algorithm: HashAlgorithm,
  message: string,
  encoding: DigestEncoding = "hex-upper",
): string {
  return encode(createHash(algorithm).update(message, "utf8").digest(), encoding);
}

/**
 * Compares two strings, such as signatures, in constant time. Both sides are hashed first, so length does not leak. The comparison is exact, so normalize case first if a provider needs that.
 * @param a - The first string.
 * @param b - The second string.
 * @returns True when the strings are identical.
 */
export function safeEqual(a: string, b: string): boolean {
  const left = createHash("sha256").update(a, "utf8").digest();
  const right = createHash("sha256").update(b, "utf8").digest();
  return timingSafeEqual(left, right);
}

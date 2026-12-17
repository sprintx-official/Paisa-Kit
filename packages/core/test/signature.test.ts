import { describe, expect, it } from "vitest";
import { hash, hmac, safeEqual } from "@paisakit/core";

describe("safeEqual", () => {
  it("matches equal strings and rejects different ones", () => {
    expect(safeEqual("ABC123", "ABC123")).toBe(true);
    expect(safeEqual("ABC123", "ABC124")).toBe(false);
    expect(safeEqual("ABC123", "abc123")).toBe(false);
  });

  it("handles different lengths and empty values without throwing", () => {
    expect(safeEqual("abc", "abcd")).toBe(false);
    expect(safeEqual("", "")).toBe(true);
    expect(safeEqual("", "x")).toBe(false);
    expect(safeEqual("é", "é")).toBe(true);
  });
});

describe("hmac and hash", () => {
  it("matches known HMAC-SHA256 output (RFC 4231 test case 2)", () => {
    expect(hmac("sha256", "Jefe", "what do ya want for nothing?", "hex-lower")).toBe(
      "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843",
    );
  });

  it("supports encodings", () => {
    expect(hash("sha256", "abc", "hex-lower")).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
    expect(hash("sha256", "abc", "hex-upper")).toBe(
      "BA7816BF8F01CFEA414140DE5DAE2223B00361A396177A9CB410FF61F20015AD",
    );
    expect(hash("sha256", "abc", "base64")).toBe("ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0=");
  });
});

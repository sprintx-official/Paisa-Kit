import { describe, expect, it } from "vitest";
import { PaisaKitError, checkoutResponse, isPaisaKitError } from "@paisakit/core";

describe("checkoutResponse", () => {
  it("redirects for a GET payment page", () => {
    const response = checkoutResponse({ url: "https://bank.example/pay?a=1", method: "GET" });
    expect(response).toMatchObject({
      status: 303,
      headers: { location: "https://bank.example/pay?a=1", "cache-control": "no-store" },
      body: "",
    });
  });

  it("returns a self-submitting form for a POST payment page", () => {
    const response = checkoutResponse({
      url: "https://bank.example/pay?a=1&b=2",
      method: "POST",
      fields: { TransactionID: "123" },
    });
    expect(response.status).toBe(200);
    expect(response.headers["content-type"]).toBe("text/html; charset=utf-8");
    expect(response.headers["cache-control"]).toBe("no-store");
    expect(response.body).toContain('method="post" action="https://bank.example/pay?a=1&amp;b=2"');
    expect(response.body).toContain('type="hidden" name="TransactionID" value="123"');
    expect(response.body).toContain("<noscript>");
    expect(response.body).toContain("submit()");
  });

  it("escapes values so they cannot break out of the page", () => {
    const { body } = checkoutResponse({
      url: "https://bank.example/pay",
      method: "POST",
      fields: { note: '"><script>alert(1)</script>' },
    });
    expect(body).not.toContain("<script>alert");
    expect(body).toContain("&quot;&gt;&lt;script&gt;");
  });

  it("refuses addresses that are not http or https", () => {
    expect(() => checkoutResponse({ url: "javascript:alert(1)", method: "GET" })).toThrow(
      PaisaKitError,
    );
  });
});

describe("isPaisaKitError", () => {
  it("recognises an error made by another copy of the package", () => {
    const other = Object.assign(new Error("x"), {
      code: "SIGNATURE_INVALID",
      [Symbol.for("paisakit.error")]: true,
    });
    expect(isPaisaKitError(other)).toBe(true);
    expect(isPaisaKitError(new Error("x"))).toBe(false);
    expect(isPaisaKitError(null)).toBe(false);
  });
});

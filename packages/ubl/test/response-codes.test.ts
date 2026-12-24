import { describe, expect, it } from "vitest";
import { statusOf } from "../src/gateway-call.js";

describe("UBL response codes", () => {
  it("treats only 0 as paid", () => {
    expect(statusOf("0")).toBe("paid");
  });

  it.each(["000", "00", "200", "121"])("keeps success-like code %s pending", (code) => {
    expect(statusOf(code)).toBe("pending");
  });

  it.each(["58", "058", "62", "118", "199", "210", "999"])("keeps %s pending", (code) => {
    expect(statusOf(code)).toBe("pending");
  });

  it.each(["6824", "112", "0112"])("reports %s as cancelled by the customer", (code) => {
    expect(statusOf(code)).toBe("cancelled");
  });

  it.each(["51", "095", "6820", "6804"])("treats %s as failed", (code) => {
    expect(statusOf(code)).toBe("failed");
  });
});

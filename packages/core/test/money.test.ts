import { describe, expect, it } from "vitest";
import { Money, PaisaKitError } from "@paisakit/core";

describe("Money", () => {
  it("parses decimal strings exactly", () => {
    expect(Money.fromMajor("1234.50").toMinorString()).toBe("123450");
    expect(Money.fromMajor("0.1").toMinorString()).toBe("10");
    expect(Money.fromMajor("1500").toDecimalString()).toBe("1500.00");
    expect(Money.fromMajor("0.07").toDecimalString()).toBe("0.07");
    expect(Money.fromMajor(0).toDecimalString()).toBe("0.00");
  });

  it("does not suffer float errors when adding", () => {
    const sum = Money.fromMajor("0.1").add(Money.fromMajor("0.2"));
    expect(sum.toDecimalString()).toBe("0.30");
    expect(sum.equals(Money.fromMajor("0.3"))).toBe(true);
  });

  it("rejects float noise, extra precision, negatives and junk instead of rounding", () => {
    for (const bad of [0.1 + 0.2, "10.005", "-5", "1e3", "", "abc", "1,000", NaN, Infinity, "1."]) {
      expect(() => Money.fromMajor(bad as string | number), String(bad)).toThrow(PaisaKitError);
    }
  });

  it("accepts integer minor units only", () => {
    expect(Money.fromMinor(12345).toDecimalString()).toBe("123.45");
    expect(Money.fromMinor("5").toDecimalString()).toBe("0.05");
    expect(Money.fromMinor(10n ** 20n).toDecimalString()).toBe("1000000000000000000.00");
    expect(() => Money.fromMinor(1.5)).toThrow(PaisaKitError);
    expect(() => Money.fromMinor(-1)).toThrow(PaisaKitError);
    expect(() => Money.fromMinor("12.5")).toThrow(PaisaKitError);
    expect(() => Money.fromMinor(Number.MAX_SAFE_INTEGER + 1)).toThrow(PaisaKitError);
  });

  it("subtracts, compares and refuses negative results", () => {
    const a = Money.fromMajor("10.00");
    const b = Money.fromMajor("2.50");
    expect(a.subtract(b).toDecimalString()).toBe("7.50");
    expect(() => b.subtract(a)).toThrow(PaisaKitError);
    expect(a.compareTo(b)).toBe(1);
    expect(b.compareTo(a)).toBe(-1);
    expect(a.compareTo(Money.fromMajor("10"))).toBe(0);
    expect(Money.fromMinor(0).isZero()).toBe(true);
    expect(a.isPositive()).toBe(true);
  });

  it("rejects unsupported currencies", () => {
    expect(() => Money.fromMajor("1", "USD" as "PKR")).toThrow(PaisaKitError);
  });

  it("serializes without losing precision", () => {
    expect(JSON.stringify({ amount: Money.fromMajor("99.90") })).toBe(
      '{"amount":{"amount":"99.90","currency":"PKR"}}',
    );
    expect(String(Money.fromMajor("5"))).toBe("PKR 5.00");
  });
});

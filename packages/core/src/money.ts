import { PaisaKitError } from "./errors.js";

/**
 * Only PKR is supported for now. UBL's guide examples use AED, which is an open
 * item in the SRS, so no other currency is added until it is confirmed.
 */
export type CurrencyCode = "PKR";

const EXPONENT: Record<CurrencyCode, number> = { PKR: 2 };

function assertCurrency(currency: string): asserts currency is CurrencyCode {
  if (!(currency in EXPONENT)) {
    throw new PaisaKitError("VALIDATION_ERROR", `Unsupported currency: ${currency}`);
  }
}

/**
 * An amount of money held as an integer count of minor units (paisa).
 * Floats are never used, so there are no rounding errors. Amounts are never negative.
 */
export class Money {
  private constructor(
    readonly minor: bigint,
    readonly currency: CurrencyCode,
  ) {}

  /** From an integer count of paisa, e.g. `fromMinor(12345)` is Rs 123.45. */
  static fromMinor(minor: bigint | number | string, currency: CurrencyCode = "PKR"): Money {
    assertCurrency(currency);
    let value: bigint;
    if (typeof minor === "bigint") {
      value = minor;
    } else if (typeof minor === "number") {
      if (!Number.isSafeInteger(minor)) {
        throw new PaisaKitError("VALIDATION_ERROR", "Minor units must be a safe integer");
      }
      value = BigInt(minor);
    } else {
      const text = minor.trim();
      if (!/^-?\d+$/.test(text)) {
        throw new PaisaKitError("VALIDATION_ERROR", "Minor units must be an integer string");
      }
      value = BigInt(text);
    }
    if (value < 0n) {
      throw new PaisaKitError("VALIDATION_ERROR", "Amount cannot be negative");
    }
    return new Money(value, currency);
  }

  /**
   * From a decimal amount in rupees, e.g. `"1234.50"`. Strings are preferred.
   * Anything with more precision than the currency allows is rejected, never rounded,
   * so `0.1 + 0.2` style float results (`0.30000000000000004`) fail loudly.
   */
  static fromMajor(value: string | number, currency: CurrencyCode = "PKR"): Money {
    assertCurrency(currency);
    if (typeof value === "number" && !Number.isFinite(value)) {
      throw new PaisaKitError("VALIDATION_ERROR", "Amount must be a finite number");
    }
    const exponent = EXPONENT[currency];
    const match = new RegExp(`^(\\d+)(?:\\.(\\d{1,${exponent}}))?$`).exec(String(value).trim());
    if (!match) {
      throw new PaisaKitError(
        "VALIDATION_ERROR",
        `Invalid amount. Use a non-negative decimal with at most ${exponent} decimal places.`,
      );
    }
    const whole = match[1] as string;
    const fraction = (match[2] ?? "").padEnd(exponent, "0");
    return new Money(BigInt(whole + fraction), currency);
  }

  isZero(): boolean {
    return this.minor === 0n;
  }

  isPositive(): boolean {
    return this.minor > 0n;
  }

  equals(other: Money): boolean {
    return this.currency === other.currency && this.minor === other.minor;
  }

  compareTo(other: Money): -1 | 0 | 1 {
    this.assertSameCurrency(other);
    return this.minor < other.minor ? -1 : this.minor > other.minor ? 1 : 0;
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.minor + other.minor, this.currency);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    if (other.minor > this.minor) {
      throw new PaisaKitError("VALIDATION_ERROR", "Amount cannot be negative");
    }
    return new Money(this.minor - other.minor, this.currency);
  }

  /** Integer paisa as a string, e.g. `"123450"`. For providers that want minor units. */
  toMinorString(): string {
    return this.minor.toString();
  }

  /** Fixed decimal rupees, e.g. `"1234.50"`. For providers that want a decimal amount. */
  toDecimalString(): string {
    const exponent = EXPONENT[this.currency];
    const digits = this.minor.toString().padStart(exponent + 1, "0");
    return `${digits.slice(0, -exponent)}.${digits.slice(-exponent)}`;
  }

  toString(): string {
    return `${this.currency} ${this.toDecimalString()}`;
  }

  toJSON(): { amount: string; currency: CurrencyCode } {
    return { amount: this.toDecimalString(), currency: this.currency };
  }

  private assertSameCurrency(other: Money): void {
    if (other.currency !== this.currency) {
      throw new PaisaKitError("VALIDATION_ERROR", "Currency mismatch");
    }
  }
}

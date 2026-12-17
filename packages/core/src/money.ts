import { PaisaKitError } from "./errors.js";

/** Supported currencies. Only PKR for now. */
export type CurrencyCode = "PKR";

const EXPONENT: Record<CurrencyCode, number> = { PKR: 2 };

function assertCurrency(currency: string): asserts currency is CurrencyCode {
  if (!(currency in EXPONENT)) {
    throw new PaisaKitError("VALIDATION_ERROR", `Unsupported currency: ${currency}`);
  }
}

/** An amount held as a whole number of minor units (paisa), so there are no rounding errors. Never negative. */
export class Money {
  private constructor(
    readonly minor: bigint,
    readonly currency: CurrencyCode,
  ) {}

  /**
   * Creates an amount from a whole number of paisa, for example `fromMinor(12345)` is Rs 123.45.
   * @param minor - Paisa as a bigint, a safe integer or an integer string.
   * @param currency - The currency, PKR by default.
   * @returns The amount.
   * @throws `VALIDATION_ERROR` when the value is negative, not an integer or in an unsupported currency.
   */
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
   * Creates an amount from a decimal in rupees such as `"1234.50"`. Extra precision is rejected, never rounded, so float noise such as `0.30000000000000004` fails.
   * @param value - The amount as a decimal string, or a number whose text is exact.
   * @param currency - The currency, PKR by default.
   * @returns The amount.
   * @throws `VALIDATION_ERROR` when the value is negative, too precise, not a plain decimal or in an unsupported currency.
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

  /**
   * Tells whether the amount is zero.
   * @returns True when the amount is zero.
   */
  isZero(): boolean {
    return this.minor === 0n;
  }

  /**
   * Tells whether the amount is above zero.
   * @returns True when the amount is above zero.
   */
  isPositive(): boolean {
    return this.minor > 0n;
  }

  /**
   * Tells whether two amounts are the same.
   * @param other - The amount to compare with.
   * @returns True when currency and value are the same.
   */
  equals(other: Money): boolean {
    return this.currency === other.currency && this.minor === other.minor;
  }

  /**
   * Compares two amounts of the same currency.
   * @param other - The amount to compare with.
   * @returns -1 when smaller, 0 when equal, 1 when larger.
   * @throws `VALIDATION_ERROR` when the currencies differ.
   */
  compareTo(other: Money): -1 | 0 | 1 {
    this.assertSameCurrency(other);
    return this.minor < other.minor ? -1 : this.minor > other.minor ? 1 : 0;
  }

  /**
   * Adds two amounts of the same currency.
   * @param other - The amount to add.
   * @returns The sum.
   * @throws `VALIDATION_ERROR` when the currencies differ.
   */
  add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.minor + other.minor, this.currency);
  }

  /**
   * Subtracts an amount of the same currency.
   * @param other - The amount to take away.
   * @returns The difference.
   * @throws `VALIDATION_ERROR` when the currencies differ or the result would be negative.
   */
  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    if (other.minor > this.minor) {
      throw new PaisaKitError("VALIDATION_ERROR", "Amount cannot be negative");
    }
    return new Money(this.minor - other.minor, this.currency);
  }

  /**
   * Formats the amount as whole paisa, for example `"123450"`, for providers that want minor units.
   * @returns The integer paisa as a string.
   */
  toMinorString(): string {
    return this.minor.toString();
  }

  /**
   * Formats the amount as fixed decimal rupees, for example `"1234.50"`, for providers that want a decimal amount.
   * @returns The decimal string with two decimal places.
   */
  toDecimalString(): string {
    const exponent = EXPONENT[this.currency];
    const digits = this.minor.toString().padStart(exponent + 1, "0");
    return `${digits.slice(0, -exponent)}.${digits.slice(-exponent)}`;
  }

  /**
   * Formats the amount for display, for example `PKR 1234.50`.
   * @returns The currency and decimal amount.
   */
  toString(): string {
    return `${this.currency} ${this.toDecimalString()}`;
  }

  /**
   * Serializes the amount without losing precision.
   * @returns The decimal string and the currency.
   */
  toJSON(): { amount: string; currency: CurrencyCode } {
    return { amount: this.toDecimalString(), currency: this.currency };
  }

  private assertSameCurrency(other: Money): void {
    if (other.currency !== this.currency) {
      throw new PaisaKitError("VALIDATION_ERROR", "Currency mismatch");
    }
  }
}

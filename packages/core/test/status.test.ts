import { describe, expect, it } from "vitest";
import { PAYMENT_STATUSES, canTransition, isTerminalStatus } from "@paisakit/core";

describe("payment status", () => {
  it("lists the common states", () => {
    expect([...PAYMENT_STATUSES]).toEqual([
      "created",
      "pending",
      "paid",
      "failed",
      "cancelled",
      "refunded",
    ]);
  });

  it("allows only sensible transitions", () => {
    expect(canTransition("created", "pending")).toBe(true);
    expect(canTransition("pending", "paid")).toBe(true);
    expect(canTransition("pending", "pending")).toBe(true);
    expect(canTransition("paid", "refunded")).toBe(true);
    expect(canTransition("paid", "failed")).toBe(false);
    expect(canTransition("failed", "paid")).toBe(false);
    expect(canTransition("cancelled", "paid")).toBe(false);
    expect(canTransition("refunded", "paid")).toBe(false);
  });

  it("knows terminal states", () => {
    expect(isTerminalStatus("failed")).toBe(true);
    expect(isTerminalStatus("cancelled")).toBe(true);
    expect(isTerminalStatus("refunded")).toBe(true);
    expect(isTerminalStatus("pending")).toBe(false);
    expect(isTerminalStatus("paid")).toBe(false);
  });
});

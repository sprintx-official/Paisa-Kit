/**
 * Common payment states across all providers (FR-6).
 *
 * `pending` is also what an unknown result becomes (timeout, no answer).
 * An order may be treated as paid only when the status is `paid` and came
 * from a verified result.
 */
export const PAYMENT_STATUSES = [
  "created",
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const TRANSITIONS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  created: ["pending", "paid", "failed", "cancelled"],
  pending: ["pending", "paid", "failed", "cancelled"],
  paid: ["refunded"],
  failed: [],
  cancelled: [],
  refunded: [],
};

export function isTerminalStatus(status: PaymentStatus): boolean {
  return status === "failed" || status === "cancelled" || status === "refunded";
}

/** Whether moving from one state to another makes sense. Same-state is allowed (idempotent). */
export function canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return from === to || TRANSITIONS[from].includes(to);
}

export const PAYMENT_STATUSES = [
  "created",
  "pending",
  "paid",
  "failed",
  "cancelled",
  "refunded",
] as const;

/** A common payment state. `pending` is also what an unknown result becomes. */
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

const TRANSITIONS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  created: ["pending", "paid", "failed", "cancelled"],
  pending: ["pending", "paid", "failed", "cancelled"],
  paid: ["refunded"],
  failed: [],
  cancelled: [],
  refunded: [],
};

/**
 * Tells whether a status can no longer change.
 * @param status - The payment status.
 * @returns True for failed, cancelled and refunded.
 */
export function isTerminalStatus(status: PaymentStatus): boolean {
  return status === "failed" || status === "cancelled" || status === "refunded";
}

/**
 * Tells whether moving between two states makes sense. Staying in the same state is allowed.
 * @param from - The current status.
 * @param to - The new status.
 * @returns True when the move is allowed.
 */
export function canTransition(from: PaymentStatus, to: PaymentStatus): boolean {
  return from === to || TRANSITIONS[from].includes(to);
}

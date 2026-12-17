import type { Money } from "./money.js";
import type { PaymentStatus } from "./status.js";

/** What a provider module can do. Adapters and docs read this instead of guessing. */
export interface ProviderCapabilities {
  hostedCheckout: boolean;
  walletPayment: boolean;
  statusCheck: boolean;
  refund: boolean;
}

export interface CreateCheckoutInput {
  /** The merchant's own order id. */
  orderId: string;
  amount: Money;
  description?: string;
  /** Where the provider sends the customer back to. */
  returnUrl: string;
  customer?: { email?: string; mobile?: string };
}

/** How the app should send the customer to the provider's page. */
export interface RedirectInstruction {
  url: string;
  method: "GET" | "POST";
  /** Form fields for a POST redirect. */
  fields?: Record<string, string>;
}

export interface CheckoutResult {
  provider: string;
  orderId: string;
  status: "created";
  redirect: RedirectInstruction;
}

export interface PaymentResult {
  provider: string;
  orderId: string;
  status: PaymentStatus;
  amount?: Money;
  providerTransactionId?: string;
  /** The provider's own response code, for support and debugging. */
  providerCode?: string;
  message?: string;
}

/**
 * A result the SDK has confirmed with the provider (signature check, status
 * query or finalization call). Only this type may be used to mark an order paid.
 */
export interface VerifiedPayment extends PaymentResult {
  verified: true;
}

export interface PaymentRef {
  orderId: string;
  providerTransactionId?: string;
}

export interface WalletPaymentInput {
  orderId: string;
  amount: Money;
  mobile: string;
  description?: string;
}

export interface RefundInput {
  orderId: string;
  providerTransactionId?: string;
  amount: Money;
  /** Some banks need the original amount as well. */
  originalAmount?: Money;
  reason?: string;
}

export interface RefundResult {
  provider: string;
  orderId: string;
  status: "refunded" | "pending" | "failed";
  refundId?: string;
  amount: Money;
}

/** What an adapter hands to the shared callback handler. Framework-neutral. */
export interface CallbackInput {
  method: string;
  headers: Record<string, string | string[] | undefined>;
  query: Record<string, string>;
  /** The body exactly as received. Needed when a provider signs the raw payload. */
  rawBody: string;
}

/** What a provider module receives: the input plus the parsed body. */
export interface CallbackRequest extends CallbackInput {
  /** Top-level scalar fields from a form or JSON body, as strings. */
  body: Record<string, string>;
}

/**
 * The interface every provider module implements.
 *
 * Rules every implementation must follow:
 * - `verifyCallback` throws `SIGNATURE_INVALID` on a bad signature and only returns a
 *   result after confirming it with the provider's own verification method.
 * - An unknown outcome (timeout) is returned as status `pending`.
 * - Charges and refunds are never retried automatically.
 * - Operations the provider lacks are left undefined (see `capabilities`).
 */
export interface PaymentProvider {
  readonly id: string;
  readonly capabilities: ProviderCapabilities;
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutResult>;
  verifyCallback(request: CallbackRequest): Promise<VerifiedPayment>;
  getStatus?(ref: PaymentRef): Promise<PaymentResult>;
  payWithWallet?(input: WalletPaymentInput): Promise<PaymentResult>;
  refund?(input: RefundInput): Promise<RefundResult>;
}

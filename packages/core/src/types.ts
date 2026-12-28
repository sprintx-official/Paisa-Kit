import type { Money } from "./money.js";
import type { PaymentStatus } from "./status.js";

/** What a provider module can do. Adapters and docs read this instead of guessing. */
export interface ProviderCapabilities {
  hostedCheckout: boolean;
  walletPayment: boolean;
  statusCheck: boolean;
  refund: boolean;
}

/** Input for creating a hosted checkout payment. */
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

/** A created checkout and where to send the customer. */
export interface CheckoutResult {
  provider: string;
  orderId: string;
  status: "created";
  /** The provider's transaction id, when it has one already. Save it to look the payment up later. */
  providerTransactionId?: string;
  redirect: RedirectInstruction;
}

/** The state of a payment. */
export interface PaymentResult {
  provider: string;
  orderId: string;
  status: PaymentStatus;
  amount?: Money;
  providerTransactionId?: string;
  /** The provider's own response code, for support and debugging. */
  providerCode?: string;
  /** The provider's own description of the result. Show or log it, but decide with `status`. */
  message?: string;
  /** The bank's authorization code. Keep it to raise a payment with the bank. */
  approvalCode?: string;
}

/** A result the SDK confirmed with the provider. Only this type may be used to mark an order paid. */
export interface VerifiedPayment extends PaymentResult {
  verified: true;
}

/** Identifies a payment to look up. */
export interface PaymentRef {
  orderId: string;
  providerTransactionId?: string;
}

/** Input for a direct wallet payment. */
export interface WalletPaymentInput {
  orderId: string;
  amount: Money;
  mobile: string;
  /** The customer's email. Some providers, such as Easypaisa, require it. */
  email?: string;
  description?: string;
}

/** Input for a refund. */
export interface RefundInput {
  orderId: string;
  providerTransactionId?: string;
  amount: Money;
  /** Some banks need the original amount as well. */
  originalAmount?: Money;
  reason?: string;
}

/** The outcome of a refund request. */
export interface RefundResult {
  provider: string;
  orderId: string;
  status: "refunded" | "pending" | "failed";
  refundId?: string;
  amount: Money;
  /** The provider's own response code. */
  providerCode?: string;
  /** The provider's own description of the result. */
  message?: string;
  /** The bank's authorization code. */
  approvalCode?: string;
}

/** What an adapter hands to the shared callback handler. Framework-neutral. */
export interface CallbackInput {
  method: string;
  headers: Record<string, string | string[] | undefined>;
  query: Record<string, string>;
  /** The body exactly as received, for providers that sign the raw payload. */
  rawBody: string;
}

/** What a provider module receives: the callback input plus the parsed body. */
export interface CallbackRequest extends CallbackInput {
  /** Top-level scalar fields from a form or JSON body, as strings. */
  body: Record<string, string>;
}

/**
 * The interface every provider module implements.
 * `verifyCallback` throws `SIGNATURE_INVALID` for a bad signature and returns only after the provider's own verification. An unknown outcome is returned with status `pending`, and charges and refunds are never retried. Operations a provider lacks are left undefined; see `capabilities`.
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

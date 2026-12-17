import {
  HttpClient,
  Money,
  PaisaKitError,
  safeEqual,
  type CallbackRequest,
  type CheckoutResult,
  type CreateCheckoutInput,
  type HttpResult,
  type PaymentProvider,
  type PaymentRef,
  type PaymentResult,
  type PaymentStatus,
  type VerifiedPayment,
  type WalletPaymentInput,
} from "@paisakit/core";
import { signMockFields } from "./gateway.js";

export interface MockProviderOptions {
  /** The mock gateway's `url`. */
  baseUrl: string;
  secret: string;
  /** Where the gateway should send callbacks. */
  callbackUrl?: string;
  timeoutMs?: number;
}

const STATUS_MAP: Record<string, PaymentStatus> = {
  success: "paid",
  failed: "failed",
  cancelled: "cancelled",
};

/**
 * A reference provider built only on `@paisakit/core`, talking to the mock gateway. It shows
 * how a real provider module follows the core rules (verified results only, timeout is pending,
 * no retries), and lets adapters and the callback handler be tested end to end.
 */
export function createMockProvider(options: MockProviderOptions): PaymentProvider {
  const http = new HttpClient({ environment: "sandbox", timeoutMs: options.timeoutMs ?? 2_000 });

  const parseSigned = (fields: Record<string, string>, orderId?: string): VerifiedPayment => {
    const given = fields["hash"] ?? "";
    if (!safeEqual(signMockFields(fields, options.secret), given)) {
      throw new PaisaKitError("SIGNATURE_INVALID", "Signature does not match");
    }
    const status = STATUS_MAP[fields["status"] ?? ""];
    if (!status || !fields["orderId"] || (orderId && fields["orderId"] !== orderId)) {
      throw new PaisaKitError("PROVIDER_ERROR", "Unexpected provider response");
    }
    const result: VerifiedPayment = {
      verified: true,
      provider: "mock",
      orderId: fields["orderId"],
      status,
      amount: Money.fromMajor(fields["amount"] ?? ""),
    };
    if (fields["transactionId"]) result.providerTransactionId = fields["transactionId"];
    if (fields["responseCode"]) result.providerCode = fields["responseCode"];
    return result;
  };

  const fromHttp = (outcome: HttpResult, orderId: string, amount?: Money): PaymentResult => {
    if (outcome.outcome === "pending") {
      const pending: PaymentResult = {
        provider: "mock",
        orderId,
        status: "pending",
        message: outcome.message,
      };
      if (amount) pending.amount = amount;
      return pending;
    }
    let fields: Record<string, string>;
    try {
      fields = JSON.parse(outcome.body) as Record<string, string>;
    } catch {
      throw new PaisaKitError("PROVIDER_ERROR", "Provider returned an unreadable response");
    }
    return parseSigned(fields, orderId);
  };

  return {
    id: "mock",
    capabilities: { hostedCheckout: true, walletPayment: true, statusCheck: true, refund: false },

    async createCheckout(input: CreateCheckoutInput): Promise<CheckoutResult> {
      const result = await http.request({
        method: "POST",
        url: `${options.baseUrl}/api/orders`,
        json: {
          orderId: input.orderId,
          amount: input.amount.toDecimalString(),
          ...(options.callbackUrl ? { callbackUrl: options.callbackUrl } : {}),
        },
      });
      if (result.outcome !== "response" || result.status !== 201) {
        throw new PaisaKitError("PROVIDER_ERROR", "Could not create the checkout");
      }
      const { paymentUrl } = JSON.parse(result.body) as { paymentUrl: string };
      return {
        provider: "mock",
        orderId: input.orderId,
        status: "created",
        redirect: { url: paymentUrl, method: "GET" },
      };
    },

    async verifyCallback(request: CallbackRequest): Promise<VerifiedPayment> {
      return parseSigned(request.body);
    },

    async getStatus(ref: PaymentRef): Promise<PaymentResult> {
      const result = await http.request({
        method: "GET",
        url: `${options.baseUrl}/api/status/${encodeURIComponent(ref.orderId)}`,
      });
      return fromHttp(result, ref.orderId);
    },

    async payWithWallet(input: WalletPaymentInput): Promise<PaymentResult> {
      // One attempt only. A timeout becomes "pending"; the SDK never sends a second charge.
      const result = await http.request({
        method: "POST",
        url: `${options.baseUrl}/api/charge`,
        json: { orderId: input.orderId, amount: input.amount.toDecimalString() },
      });
      return fromHttp(result, input.orderId, input.amount);
    },
  };
}

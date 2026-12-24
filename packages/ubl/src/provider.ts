import {
  PaisaKitError,
  type CallbackRequest,
  type CheckoutResult,
  type CreateCheckoutInput,
  type PaymentProvider,
  type RefundInput,
  type RefundResult,
  type VerifiedPayment,
} from "@paisakit/core";
import { resolveConfig, type ResolvedConfig, type UblConfig } from "./config.js";
import { assertOrderId, callGateway, details, sameAmount, statusOf } from "./gateway-call.js";
import { readSignedOrder, signReturnUrl } from "./return-url.js";

function paymentPage(value: unknown, config: ResolvedConfig): string {
  const url = typeof value === "string" && URL.canParse(value) ? new URL(value) : undefined;
  const local = config.environment === "sandbox" && url?.hostname === "127.0.0.1";
  if (!url || (url.protocol !== "https:" && !local)) {
    throw new PaisaKitError("PROVIDER_ERROR", "UBL did not return a usable payment page");
  }
  return url.toString();
}

async function createCheckout(
  config: ResolvedConfig,
  input: CreateCheckoutInput,
): Promise<CheckoutResult> {
  assertOrderId(input.orderId);
  if (!input.amount.isPositive()) {
    throw new PaisaKitError("VALIDATION_ERROR", "Amount must be above zero");
  }
  const name = (input.description ?? "").replace(/\s+/g, " ").trim().slice(0, 25).trim();
  const answer = await callGateway(config, "Registration", {
    Currency: input.amount.currency,
    Amount: input.amount.toDecimalString(),
    OrderID: input.orderId,
    OrderName: name || `Order ${input.orderId}`,
    ReturnPath: signReturnUrl(input.returnUrl, input, config.password),
    Channel: "Web",
    TransactionHint: "CPT:Y;VCC:Y;",
    Store: config.store,
    Terminal: config.terminal,
  });
  if (!answer) {
    throw new PaisaKitError("NETWORK_ERROR", "UBL did not answer the registration");
  }
  const transactionId = answer.fields["TransactionID"];
  if (answer.code !== "0" || typeof transactionId !== "string" || !transactionId) {
    throw new PaisaKitError("PROVIDER_ERROR", "UBL refused the registration", {
      details: { providerCode: answer.code },
    });
  }
  return {
    provider: "ubl",
    orderId: input.orderId,
    status: "created",
    providerTransactionId: transactionId,
    redirect: {
      url: paymentPage(answer.fields["PaymentPortal"], config),
      method: "POST",
      fields: { TransactionID: transactionId },
    },
  };
}

async function verifyReturn(
  config: ResolvedConfig,
  request: CallbackRequest,
): Promise<VerifiedPayment> {
  const order = readSignedOrder(request.query, config.password);
  const transactionId = request.body["TransactionID"];
  if (!transactionId) {
    throw new PaisaKitError("VALIDATION_ERROR", "TransactionID is missing");
  }
  const answer = await callGateway(config, "Finalization", { TransactionID: transactionId });
  const payment: VerifiedPayment = {
    verified: true,
    provider: "ubl",
    orderId: order.orderId,
    amount: order.amount,
    providerTransactionId: transactionId,
    status: answer ? statusOf(answer.code) : "pending",
  };
  if (answer) Object.assign(payment, { providerCode: answer.code }, details(answer));
  if (
    payment.status === "paid" &&
    (answer?.fields["OrderID"] !== order.orderId ||
      !sameAmount(answer.fields["Amount"], order.amount))
  ) {
    throw new PaisaKitError("SIGNATURE_INVALID", "The transaction does not match this order");
  }
  return payment;
}

async function refund(config: ResolvedConfig, input: RefundInput): Promise<RefundResult> {
  if (!input.providerTransactionId) {
    throw new PaisaKitError("VALIDATION_ERROR", "providerTransactionId is required");
  }
  if (!input.originalAmount?.equals(input.amount) || !input.amount.isPositive()) {
    throw new PaisaKitError(
      "VALIDATION_ERROR",
      "UBL refunds the full amount only. Pass originalAmount equal to amount.",
    );
  }
  const answer = await callGateway(config, "Refund", {
    TransactionID: input.providerTransactionId,
    Amount: input.amount.toDecimalString(),
    Currency: input.amount.currency,
  });
  const status = answer ? statusOf(answer.code) : "pending";
  return {
    provider: "ubl",
    orderId: input.orderId,
    amount: input.amount,
    status: status === "paid" ? "refunded" : status === "pending" ? "pending" : "failed",
    ...(answer ? { providerCode: answer.code, ...details(answer) } : {}),
  };
}

/**
 * Creates the UBL provider for hosted card checkout. Payments are confirmed with the finalization call. UBL has no status check here, and refunds are off unless enabled.
 * @param config - Credentials, environment and options.
 * @returns A provider to use for checkout and with the shared callback handler.
 * @throws `CONFIG_ERROR` when credentials, or the production URL, are missing.
 */
export function createUblProvider(config: UblConfig): PaymentProvider {
  const resolved = resolveConfig(config);
  const refundsEnabled = config.refundsEnabled === true;
  return {
    id: "ubl",
    capabilities: {
      hostedCheckout: true,
      walletPayment: false,
      statusCheck: false,
      refund: refundsEnabled,
    },
    createCheckout: (input) => createCheckout(resolved, input),
    verifyCallback: (request) => verifyReturn(resolved, request),
    ...(refundsEnabled ? { refund: (input: RefundInput) => refund(resolved, input) } : {}),
  };
}

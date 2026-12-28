import {
  Money,
  PaisaKitError,
  type PaymentProvider,
  type PaymentRef,
  type PaymentResult,
  type VerifiedPayment,
  type WalletPaymentInput,
} from "@paisakit/core";
import { resolveConfig, type EasypaisaConfig, type ResolvedConfig } from "./config.js";
import { assertSameOrder, callGateway, details } from "./gateway-call.js";

const REFUSED_CODES = new Set(["0013", "0014"]);

function requireText(value: string | undefined, pattern: RegExp, message: string): string {
  if (!value || !pattern.test(value)) {
    throw new PaisaKitError("VALIDATION_ERROR", message);
  }
  return value;
}

function orderIdOf(value: string): string {
  return requireText(value, /\S/, "Easypaisa needs an order id");
}

function amountOf(value: unknown): Money | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  try {
    return Money.fromMajor(value);
  } catch {
    return undefined;
  }
}

async function payWithWallet(
  config: ResolvedConfig,
  input: WalletPaymentInput,
): Promise<PaymentResult> {
  const orderId = orderIdOf(input.orderId);
  if (!input.amount.isPositive()) {
    throw new PaisaKitError("VALIDATION_ERROR", "Amount must be above zero");
  }
  const mobile = requireText(input.mobile, /^03\d{9}$/, "Easypaisa mobile numbers are 03XXXXXXXXX");
  const email = requireText(
    input.email,
    /^[^\s@]+@[^\s@]+$/,
    "Easypaisa needs the customer's email",
  );
  const answer = await callGateway(config, "initiate-ma-transaction", {
    orderId,
    storeId: config.storeId,
    transactionAmount: input.amount.toDecimalString(),
    transactionType: "MA",
    mobileAccountNo: mobile,
    emailAddress: email,
  });
  const result: PaymentResult = {
    provider: "easypaisa",
    orderId,
    amount: input.amount,
    status: "pending",
  };
  if (!answer) return result;
  Object.assign(result, details(answer));
  if (!answer.trusted) return result;
  if (REFUSED_CODES.has(answer.code)) result.status = "failed";
  if (answer.code === "0000") {
    assertSameOrder(config, answer, orderId);
    const transactionId = answer.fields["transactionId"];
    if (typeof transactionId === "string" && transactionId) {
      result.providerTransactionId = transactionId;
    }
  }
  return result;
}

async function getStatus(
  config: ResolvedConfig,
  ref: PaymentRef,
): Promise<PaymentResult | VerifiedPayment> {
  const orderId = orderIdOf(ref.orderId);
  const answer = await callGateway(config, "inquire-transaction", {
    orderId,
    accountNum: config.accountNumber,
    storeId: config.storeId,
  });
  const result: PaymentResult = {
    provider: "easypaisa",
    orderId,
    status: "pending",
    ...(ref.providerTransactionId ? { providerTransactionId: ref.providerTransactionId } : {}),
  };
  if (!answer) return result;
  Object.assign(result, details(answer));
  if (!answer.trusted || answer.code !== "0000") return result;
  assertSameOrder(config, answer, orderId);
  const amount = amountOf(answer.fields["transactionAmount"]);
  return {
    ...result,
    ...(amount ? { amount } : {}),
    status: answer.fields["transactionStatus"] === "PAID" ? "paid" : "pending",
    verified: true,
  };
}

function unsupported(what: string): Promise<never> {
  return Promise.reject(
    new PaisaKitError("UNSUPPORTED_OPERATION", `Easypaisa ${what} is not supported yet`),
  );
}

/**
 * Creates the Easypaisa provider for wallet payment and status check. Only the status check can report a payment as paid. Hosted checkout and refunds are not supported.
 * @param config - Credentials, keys, environment and options.
 * @returns A provider with `payWithWallet` and `getStatus`.
 * @throws `CONFIG_ERROR` when a credential, a key or the production URL is missing or unusable.
 */
export function createEasypaisaProvider(config: EasypaisaConfig): PaymentProvider {
  const resolved = resolveConfig(config);
  return {
    id: "easypaisa",
    capabilities: {
      hostedCheckout: false,
      walletPayment: true,
      statusCheck: true,
      refund: false,
    },
    createCheckout: () => unsupported("hosted checkout"),
    verifyCallback: () => unsupported("callback handling"),
    payWithWallet: (input) => payWithWallet(resolved, input),
    getStatus: (ref) => getStatus(resolved, ref),
  };
}

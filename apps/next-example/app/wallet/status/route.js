import { easypaisa, failure, price } from "../../../lib/wallet.js";

export const dynamic = "force-dynamic";

export async function GET(request) {
  const order = new URL(request.url).searchParams.get("order") ?? "";
  try {
    const result = await easypaisa().getStatus({ orderId: order });
    const wrongAmount = result.status === "paid" && !result.amount?.equals(price);
    return new Response(`Payment status: ${wrongAmount ? "amount mismatch" : result.status}`);
  } catch (error) {
    return failure(error);
  }
}

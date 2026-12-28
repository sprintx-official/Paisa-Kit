import { easypaisa, failure, html, price } from "../../lib/wallet.js";

export const dynamic = "force-dynamic";

const form = `<form method="post" action="/wallet">
<p><label>Mobile <input name="mobile" placeholder="03XXXXXXXXX" required></label></p>
<p><label>Email <input name="email" type="email" required></label></p>
<button>Pay PKR 10.00 with Easypaisa</button></form>`;

export function GET() {
  return html(form);
}

export async function POST(request) {
  const fields = await request.formData();
  const orderId = `W${Date.now().toString(36)}`;
  try {
    const started = await easypaisa().payWithWallet({
      orderId,
      amount: price,
      mobile: String(fields.get("mobile") ?? ""),
      email: String(fields.get("email") ?? ""),
    });
    return html(
      `<p>Payment status: ${started.status}</p><a href="/wallet/status?order=${orderId}">Check status</a>`,
    );
  } catch (error) {
    return failure(error);
  }
}

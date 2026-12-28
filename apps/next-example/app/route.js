export function GET() {
  return new Response(
    '<!doctype html><a href="/checkout">Pay PKR 10.00</a> <a href="/wallet">Pay with Easypaisa</a>',
    {
      headers: { "content-type": "text/html; charset=utf-8" },
    },
  );
}

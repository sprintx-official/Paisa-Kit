export function GET() {
  return new Response('<!doctype html><a href="/checkout">Pay PKR 10.00</a>', {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

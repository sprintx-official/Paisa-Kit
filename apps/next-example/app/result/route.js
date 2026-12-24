export function GET(request) {
  const status = new URL(request.url).searchParams.get("status");
  return new Response(`Payment status: ${status}`, {
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

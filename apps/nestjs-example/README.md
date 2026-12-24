# NestJS example

Checkout, return and result pages for UBL hosted card payments.

1. Put `UBL_CUSTOMER`, `UBL_USERNAME` and `UBL_PASSWORD` in `.env.local` at the repository root. It is never committed.
2. From the repository root run `pnpm install` and `pnpm build`.
3. Run `pnpm --filter paisakit-example-nestjs build`, then `pnpm --filter paisakit-example-nestjs start`.
4. Open http://localhost:3000.

Optional variables: `UBL_BASE_URL`, and `APP_URL` when the app is not on http://localhost:3000.

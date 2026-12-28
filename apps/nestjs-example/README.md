# NestJS example

Checkout, return and result pages for UBL hosted card payments.

1. Put `UBL_CUSTOMER`, `UBL_USERNAME` and `UBL_PASSWORD` in `.env.local` at the repository root. It is never committed.
2. From the repository root run `pnpm install` and `pnpm build`.
3. Run `pnpm --filter paisakit-example-nestjs build`, then `pnpm --filter paisakit-example-nestjs start`.
4. Open http://localhost:3000.

Optional variables: `UBL_BASE_URL`, and `APP_URL` when the app is not on http://localhost:3000.

## Easypaisa wallet payment

Open http://localhost:3000/wallet for a wallet payment and its status check. Add these to `.env.local`, with each key in quotes so it can span lines:

`EASYPAISA_STORE_ID`, `EASYPAISA_USERNAME`, `EASYPAISA_PASSWORD`, `EASYPAISA_ACCOUNT_NUMBER`, `EASYPAISA_PRIVATE_KEY`, `EASYPAISA_PUBLIC_KEY` (Easypaisa's key) and, optionally, `EASYPAISA_BASE_URL`.

This has been run against a local mock gateway only, not Easypaisa's sandbox.

The app also sets up UBL when it starts, so set the three `UBL_` variables too. Any placeholder works if you only try Easypaisa.

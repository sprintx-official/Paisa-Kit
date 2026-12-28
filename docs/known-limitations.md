# Known limitations

Shortcuts we took on purpose and plan to fix. Each one has a planned fix and a clear "done when", so it can be turned into an issue.

## 1. Duplicate callbacks are only detected within one process

Status: open. Priority: high before merchants run more than one server.

**What happens.** Providers often send the same callback more than once. The shared callback handler remembers events it has already handled, so the application's `onPayment` runs once. The built-in `MemoryDedupeStore` keeps that memory in the server's RAM.

**The problem.** With two or more servers, or after a restart, the memory is not shared. A repeated callback can reach another server, which handles it again. The result could be a double confirmation email or an order marked paid twice.

**Today.** The handler accepts any `CallbackDedupeStore`, so a merchant can plug in their own shared store. The limitation is described in [ADR 0005](adr/0005-verified-payments-and-callback-handler.md) and in the JSDoc of `MemoryDedupeStore`.

**Planned fix.** Provide a shared-store option, such as a Redis or database adapter, behind the existing `CallbackDedupeStore` interface, or document a recommended implementation.

**Done when.**

- A duplicate callback sent to two different server instances is handled once, shown by a test.
- The docs tell merchants who run more than one server to use a shared store.

## 2. The TLS test needs `openssl`

Status: open. Priority: low.

**What happens.** The test in `packages/core/test/http.test.ts` that proves the HTTP client rejects an untrusted certificate runs the `openssl` command to create a throwaway certificate each time. This keeps any private key out of the repository.

**The problem.** On a machine without `openssl`, that test fails, so the full suite cannot pass. It works on Windows with Git installed and on GitHub's Ubuntu runners, so it blocks nobody today. The reasoning is in [ADR 0004](adr/0004-safe-http-client.md).

**Planned fix.** Generate the self-signed certificate in Node, for example with a small test-only dependency, and keep the rule that no private key is committed.

**Done when.**

- The TLS test passes on a machine with no `openssl` installed.
- The README no longer lists `openssl` as a requirement.

## 3. UBL has no status check

Status: open. Priority: high.

**What happens.** A UBL payment is confirmed only when the customer's browser returns and finalization runs.

**The problem.** If the customer never returns, or finalization gets no answer, the order stays `pending` with no way to ask the bank from code.

**Today.** The merchant checks the payment in the bank's merchant portal. The guide's list query, `QueryTransactionsByLastState`, was tried in the sandbox. Its rows carry the last step reached and no approved or declined field, so it cannot safely confirm a payment.

**Planned fix.** Add `getStatus` once the bank's Query Transaction document is available.

**Done when.**

- A pending payment can be resolved from code, shown by a test and a sandbox run.

## 4. UBL refunds are not proven in production

Status: open. Priority: medium.

**What happens.** On the demo sandbox account, refunds sent minutes after payment were refused with code `6888`, "Not enough captured amount". Refunds sent later succeeded. An unpaid order is refused with code `6837`.

**The problem.** No refund has been run on a production account. The likely reason for the early refusal is that the amount was not yet settled to the merchant, which the bank has not confirmed. We also do not know how long settlement takes.

**Today.** Refunds are off by default.

**Planned fix.** Ask the bank when a payment can be refunded, and test one refund on a production account.

**Done when.**

- A refund succeeds on a production account.
- The package README says when a paid order can be refunded.

## 5. Easypaisa is not yet checked against Easypaisa

Status: open. Priority: high.

**What happens.** The Easypaisa package is built from the integration guides and tested against our own mock gateway only.

**The problem.** We have no sandbox account yet. The guides leave open how the signature is encoded (one text sample encodes it twice, the request samples once), the exact shape of the status reply, the status values other than `PAID`, and whether a success reply to the wallet request means money was taken. Hosted checkout and refunds are not built, as we have no guide for them.

**Today.** Only a signed status reply saying `PAID` marks a payment paid. Anything unclear stays `pending`. The package is marked private, so it is not released to npm.

**Planned fix.** Run both calls in the sandbox, and add hosted checkout when its guide is available.

**Done when.**

- A wallet payment and its status check succeed in the sandbox.
- The package README lists the sandbox results.
- The package is no longer marked private.

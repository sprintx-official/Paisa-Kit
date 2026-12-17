# Scope

What PaisaKit is, what it covers today, and what it does not do. This is the public summary for contributors.

## What PaisaKit is

An open-source TypeScript SDK that lets developers add Pakistani wallet and bank payments to their own servers without rewriting the same integration code for every project. It runs on the merchant's own server with the merchant's own provider accounts. It is not a hosted payment service and it never holds money.

PaisaKit is unofficial. It is not affiliated with, endorsed by or supported by any payment provider.

## Who it is for

Developers who integrate payments with their own merchant accounts, mostly in JavaScript and TypeScript, and later in Python.

## Phase 1

| Area      | Included                                      |
| --------- | --------------------------------------------- |
| Providers | JazzCash, Easypaisa, UBL                      |
| Adapters  | Express.js, Next.js, NestJS                   |
| Docs      | Setup guides, API reference and examples      |
| Core      | One shared interface, payment states, errors  |
| Testing   | A local mock gateway and automated test suite |

Each provider supports what its own API allows:

| Feature               | JazzCash | Easypaisa  | UBL                        |
| --------------------- | -------- | ---------- | -------------------------- |
| Hosted checkout       | Yes      | Yes        | Yes                        |
| Payment verification  | Yes      | Yes        | Yes                        |
| Payment status check  | Yes      | Yes        | Where the bank supports it |
| Direct wallet payment | Yes      | Yes        | Not applicable             |
| Refund                | Yes      | If offered | If the bank enables it     |

Features a provider does not offer are not faked. The SDK reports what each provider can do.

## Later

- **Phase 2:** an MCP server for coding agents, a Python SDK (FastAPI, Django, Flask) and HBL.
- **Future:** more banks and ecosystems, WordPress and Shopify plugins.

## Not planned

- Recurring payments
- Direct card entry
- A separate React package
- Any hosted service

## Rules the SDK keeps

- An order is marked paid only after the server has confirmed the payment.
- Certificate checking is always on.
- An unknown result is `pending`, and a charge or refund is never repeated automatically.
- Amounts are integer paisa, with no rounding.
- Keys, passwords, CNIC and mobile numbers stay out of logs.

The reasons are in [docs/adr](adr/README.md). Known shortcuts are in [known-limitations.md](known-limitations.md).

## Contributing

Start with [CONTRIBUTING.md](../CONTRIBUTING.md). If a change goes beyond this scope, open a discussion first.

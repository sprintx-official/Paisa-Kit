# PaisaKit spec

Language-neutral description of each provider's fields, signing rules and test examples.
The TypeScript SDK and the Phase 2 Python SDK must behave the same way, so both are checked
against these plain JSON files.

Nothing here depends on a programming language. Do **not** put provider PDFs, real keys or
real merchant data in this folder. Examples use fictional values.

## Layout

```
spec/
  README.md                       this file (the format)
  runner/
    run.mjs                       CLI: node spec/runner/run.mjs
    lib.mjs                       the reference runner (no dependencies)
  providers/
    <provider-id>/
      provider.json               fields and signing rules
      vectors/
        *.json                    test examples ("vectors")
```

`providers/example` is a fictional provider that defines the format and drives the mock gateway.
Real providers (`jazzcash`, `easypaisa`, `ubl`) are added next to it.

## Run it

```
pnpm spec:test
```

It prints one `PASS` or `FAIL` line per example and exits non-zero on any failure.

## `provider.json` (specVersion 1)

| Key                   | Meaning                                                                                      |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `specVersion`         | Always `1`. A runner must refuse other values.                                               |
| `id`, `name`, `notes` | Identification.                                                                              |
| `environments`        | `sandbox` and `production` base URLs.                                                        |
| `amount`              | `currency`, `exponent` (decimal places), `format` the provider wants (`decimal` or `minor`). |
| `fields`              | Field names, types and whether they are required, per message (for example `callback`).      |
| `signing`             | Named signing rules. A vector refers to a rule by its name.                                  |

### Signing rule

```json
{
  "algorithm": "hmac-sha256",
  "key": "{secret}",
  "signatureField": "hash",
  "message": {
    "prefix": "",
    "suffix": "",
    "fields": "sorted",
    "includeNames": false,
    "separator": "&",
    "skipEmpty": true,
    "exclude": ["hash"]
  },
  "encoding": "hex-upper"
}
```

How to compute the signature:

1. Take the input `fields`. Remove every name in `message.exclude`.
2. If `message.fields` is `"sorted"`, order names by byte value of the name (ascending).
   If it is a list, use exactly that list in that order.
3. If `skipEmpty` is true, drop fields whose value is missing or `""`.
4. Render each as `value`, or as `name=value` if `includeNames` is true.
5. `message = prefix + parts.join(separator) + suffix`. In `prefix`, `suffix` and `key`,
   `{secret}` is replaced by the secret from the vector.
6. Hash with `algorithm`: `hmac-sha256`, `hmac-sha512`, `sha256` or `sha512`
   (for HMAC, `key` is the HMAC key; for plain hashes `key` is ignored).
7. Encode the digest with `encoding`: `hex-lower`, `hex-upper` or `base64`.

### RSA rules

A rule with `"algorithm": "rsa-sha256"` signs with the merchant's private key and is verified
with a public key. It has no `key`. With `"message": { "format": "json", "fields": [...] }` the
message is a compact JSON object: the listed fields, in that order, without spaces, leaving out
fields that are not given. Encode the signature with `encoding`.

No key is ever stored here, so a vector for such a rule holds only `expected.message`. Each SDK
tests signing and verification with a key pair it creates while the test runs.

Verification must compare signatures in constant time and treat a mismatch as `SIGNATURE_INVALID`.

## Vector files

Each file is `{ "specVersion": 1, "provider": "<id>", "vectors": [ ... ] }`. Every vector has an
`id`, a `kind`, an optional `description`, `inputs` and `expected`.

### `kind: "signature"`

```json
{
  "id": "callback-success",
  "kind": "signature",
  "rule": "callback",
  "inputs": { "secret": "test-secret-not-real", "fields": { "orderId": "ORD-1001" } },
  "expected": { "message": "…", "signature": "…" }
}
```

`expected.message` is optional but recommended, because it shows where two implementations differ.

### `kind: "amount"`

```json
{
  "id": "amount-one-decimal",
  "kind": "amount",
  "inputs": { "amount": "0.1" },
  "expected": { "minor": "10", "decimal": "0.10" }
}
```

`inputs.amount` is parsed as an exact decimal (never a float). `expected.minor` is the integer
count of minor units as a string and `expected.decimal` is the fixed-precision decimal string.
Use `"expected": { "error": true }` for values that must be rejected (too many decimals,
negative, float noise). An optional `exponent` (default `2`) overrides the decimal places.

## Adding a provider

1. Create `providers/<id>/provider.json` and at least one signature vector.
2. Take example values from the provider's **sandbox** results, and replace real merchant ids and
   secrets with fictional ones.
3. Run `pnpm spec:test`.
4. Write fields and rules in our own words. Do not copy text from provider guides.

// Runs the language-neutral PaisaKit spec examples. Zero dependencies, Node >= 18.
// A Python (or any other) SDK should implement the same few functions and pass the same files.
// The format is described in spec/README.md.

import { createHash, createHmac } from "node:crypto";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const SUPPORTED_SPEC_VERSION = 1;

function digest(algorithm, key, message) {
  const [kind, hashName] =
    algorithm.split("-").length === 2 ? algorithm.split("-") : ["", algorithm];
  if (kind === "hmac") return createHmac(hashName, key).update(message, "utf8").digest();
  if (algorithm === "sha256" || algorithm === "sha512")
    return createHash(algorithm).update(message, "utf8").digest();
  throw new Error(`Unsupported algorithm: ${algorithm}`);
}

function encode(buffer, encoding) {
  if (encoding === "hex-lower") return buffer.toString("hex");
  if (encoding === "hex-upper") return buffer.toString("hex").toUpperCase();
  if (encoding === "base64") return buffer.toString("base64");
  throw new Error(`Unsupported encoding: ${encoding}`);
}

/** Builds the string that gets signed, following a signing rule. */
export function buildMessage(rule, fields, secret) {
  const spec = rule.message;
  const exclude = new Set(spec.exclude ?? []);
  let names = Array.isArray(spec.fields)
    ? [...spec.fields]
    : Object.keys(fields).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)); // "sorted": byte order of the name
  names = names.filter((name) => !exclude.has(name));
  if (spec.skipEmpty) names = names.filter((name) => (fields[name] ?? "") !== "");
  const parts = names.map((name) =>
    spec.includeNames ? `${name}=${fields[name] ?? ""}` : (fields[name] ?? ""),
  );
  const fill = (text) => (text ?? "").replaceAll("{secret}", secret);
  return fill(spec.prefix) + parts.join(spec.separator ?? "") + fill(spec.suffix);
}

export function computeSignature(rule, fields, secret) {
  const key = rule.key.replaceAll("{secret}", secret);
  const message = buildMessage(rule, fields, secret);
  return { message, signature: encode(digest(rule.algorithm, key, message), rule.encoding) };
}

/** Parses a decimal amount without ever using floats. Returns the minor-unit integer string. */
export function parseAmount(input, exponent = 2) {
  const match = new RegExp(`^(\\d+)(?:\\.(\\d{1,${exponent}}))?$`).exec(String(input).trim());
  if (!match) throw new Error("invalid amount");
  return BigInt(match[1] + (match[2] ?? "").padEnd(exponent, "0")).toString();
}

export function formatDecimal(minor, exponent = 2) {
  const digits = String(minor).padStart(exponent + 1, "0");
  return `${digits.slice(0, -exponent)}.${digits.slice(-exponent)}`;
}

function runVector(vector, provider) {
  if (vector.kind === "signature") {
    const rule = provider.signing?.[vector.rule];
    if (!rule) throw new Error(`unknown signing rule "${vector.rule}"`);
    const { message, signature } = computeSignature(
      rule,
      vector.inputs.fields,
      vector.inputs.secret,
    );
    const problems = [];
    if (vector.expected.message !== undefined && vector.expected.message !== message) {
      problems.push(
        `message: expected ${JSON.stringify(vector.expected.message)}, got ${JSON.stringify(message)}`,
      );
    }
    if (vector.expected.signature !== signature) {
      problems.push(`signature: expected ${vector.expected.signature}, got ${signature}`);
    }
    return problems;
  }
  if (vector.kind === "amount") {
    const exponent = vector.exponent ?? 2;
    if (vector.expected.error) {
      try {
        parseAmount(vector.inputs.amount, exponent);
        return [`expected "${vector.inputs.amount}" to be rejected`];
      } catch {
        return [];
      }
    }
    const minor = parseAmount(vector.inputs.amount, exponent);
    const problems = [];
    if (minor !== vector.expected.minor)
      problems.push(`minor: expected ${vector.expected.minor}, got ${minor}`);
    if (formatDecimal(minor, exponent) !== vector.expected.decimal) {
      problems.push(
        `decimal: expected ${vector.expected.decimal}, got ${formatDecimal(minor, exponent)}`,
      );
    }
    return problems;
  }
  throw new Error(`unknown vector kind "${vector.kind}"`);
}

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

/** Runs every vector under `<specDir>/providers/*`. Returns one result per vector. */
export function runSpec(specDir) {
  const results = [];
  const providersDir = join(specDir, "providers");
  for (const name of readdirSync(providersDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)) {
    const providerFile = join(providersDir, name, "provider.json");
    if (!existsSync(providerFile)) continue;
    const provider = readJson(providerFile);
    if (provider.specVersion !== SUPPORTED_SPEC_VERSION) {
      results.push({
        provider: name,
        id: "(provider.json)",
        ok: false,
        problems: [`unsupported specVersion ${provider.specVersion}`],
      });
      continue;
    }
    const vectorsDir = join(providersDir, name, "vectors");
    const files = existsSync(vectorsDir)
      ? readdirSync(vectorsDir)
          .filter((f) => f.endsWith(".json"))
          .sort()
      : [];
    for (const file of files) {
      const doc = readJson(join(vectorsDir, file));
      for (const vector of doc.vectors) {
        let problems;
        try {
          problems = runVector(vector, provider);
        } catch (error) {
          problems = [error instanceof Error ? error.message : String(error)];
        }
        results.push({ provider: name, file, id: vector.id, ok: problems.length === 0, problems });
      }
    }
  }
  return results;
}

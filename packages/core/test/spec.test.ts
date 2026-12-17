import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { Money, hmac, safeEqual } from "@paisakit/core";
import { runSpec, buildMessage } from "../../../spec/runner/lib.mjs";

const specDir = fileURLToPath(new URL("../../../spec", import.meta.url));
const read = (p: string) => JSON.parse(readFileSync(`${specDir}/${p}`, "utf8"));

describe("spec examples", () => {
  it("the reference runner passes every example", () => {
    const results = runSpec(specDir) as { ok: boolean; id: string; problems: string[] }[];
    expect(results.length).toBeGreaterThan(0);
    expect(results.filter((r) => !r.ok)).toEqual([]);
  });

  it("core Money agrees with every amount vector", () => {
    for (const vector of read("providers/example/vectors/amount.json").vectors) {
      if (vector.expected.error) {
        expect(() => Money.fromMajor(vector.inputs.amount), vector.id).toThrow();
      } else {
        const money = Money.fromMajor(vector.inputs.amount);
        expect(money.toMinorString(), vector.id).toBe(vector.expected.minor);
        expect(money.toDecimalString(), vector.id).toBe(vector.expected.decimal);
      }
    }
  });

  it("core hmac and safeEqual agree with every signature vector", () => {
    const provider = read("providers/example/provider.json");
    for (const vector of read("providers/example/vectors/signature.json").vectors) {
      const rule = provider.signing[vector.rule];
      const message = buildMessage(rule, vector.inputs.fields, vector.inputs.secret);
      const signature = hmac("sha256", vector.inputs.secret, message, "hex-upper");
      expect(safeEqual(signature, vector.expected.signature), vector.id).toBe(true);
    }
  });
});

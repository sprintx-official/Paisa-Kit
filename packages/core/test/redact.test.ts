import { describe, expect, it } from "vitest";
import { createLogger, maskDigits, redact, redactString, type LogEntry } from "@paisakit/core";

const SECRETS = ["s3cr3t-merchant-key", "hunter2", "integrity-salt-value", "tok_live_abc123"];

function capture(): { entries: LogEntry[]; log: ReturnType<typeof createLogger> } {
  const entries: LogEntry[] = [];
  return { entries, log: createLogger({ level: "debug", sink: (e) => entries.push(e) }) };
}

describe("redaction by field name", () => {
  it("hides keys, passwords, tokens, salts, hashes and signatures", () => {
    const out = redact({
      merchantKey: SECRETS[0],
      password: SECRETS[1],
      pp_IntegritySalt: SECRETS[2],
      apiToken: SECRETS[3],
      pp_SecureHash: "ABCDEF",
      signature: "sig",
      headers: { Authorization: "Bearer abc.def" },
      orderId: "ORD-1",
    });
    expect(out).toEqual({
      merchantKey: "[REDACTED]",
      password: "[REDACTED]",
      pp_IntegritySalt: "[REDACTED]",
      apiToken: "[REDACTED]",
      pp_SecureHash: "[REDACTED]",
      signature: "[REDACTED]",
      headers: { Authorization: "[REDACTED]" },
      orderId: "ORD-1",
    });
  });

  it("masks CNIC and mobile fields but keeps the last four digits", () => {
    const out = redact({
      cnic: "42101-1234567-1",
      pp_MobileNumber: "03001234567",
      phone: 923001234567,
    });
    expect(out).toEqual({
      cnic: "*****-****567-1",
      pp_MobileNumber: "*******4567",
      phone: "********4567",
    });
  });

  it("redacts nested objects, arrays and errors, and survives cycles", () => {
    const cyclic: Record<string, unknown> = { name: "x", password: "p" };
    cyclic["self"] = cyclic;
    const out = redact({
      list: [{ secret: "a" }],
      cyclic,
      err: new Error("password=hunter2 failed"),
    }) as {
      list: [{ secret: string }];
      cyclic: { password: string; self: string };
      err: { message: string };
    };
    expect(out.list[0].secret).toBe("[REDACTED]");
    expect(out.cyclic.password).toBe("[REDACTED]");
    expect(out.cyclic.self).toBe("[Circular]");
    expect(out.err.message).toBe("password=[REDACTED] failed");
    expect(JSON.stringify(out)).not.toContain("hunter2");
  });
});

describe("redaction inside text", () => {
  it("masks CNIC numbers in both forms", () => {
    expect(redactString("cnic 42101-1234567-1 and 4210112345671")).toBe(
      "cnic *****-****567-1 and *********5671",
    );
  });

  it("masks Pakistani mobile numbers in common forms", () => {
    for (const phone of [
      "03001234567",
      "+923001234567",
      "923001234567",
      "0300-1234567",
      "0092 300 1234567",
    ]) {
      const out = redactString(`call ${phone} now`);
      expect(out, phone).not.toContain(phone);
      expect(out.endsWith("4567 now"), out).toBe(true);
    }
  });

  it("does not touch ordinary numbers", () => {
    expect(redactString("amount 1234.50 order 20261217")).toBe("amount 1234.50 order 20261217");
  });

  it("hides name=value and Bearer secrets in text and URLs", () => {
    const text = redactString(
      "GET /pay?password=hunter2&orderId=5&pp_SecureHash=ABC123 Authorization: Bearer abc.def-1",
    );
    expect(text).not.toContain("hunter2");
    expect(text).not.toContain("ABC123");
    expect(text).not.toContain("abc.def-1");
    expect(text).toContain("orderId=5");
  });

  it("maskDigits keeps separators", () => {
    expect(maskDigits("0300-1234567")).toBe("****-***4567");
  });
});

describe("createLogger", () => {
  it("never passes secrets or personal data to the sink", () => {
    const { entries, log } = capture();
    log.info(`charging cnic 42101-1234567-1 with key=${SECRETS[0]}`, {
      merchantKey: SECRETS[0],
      password: SECRETS[1],
      customer: { mobile: "03001234567", cnic: "4210112345671" },
      nested: { note: `token=${SECRETS[3]}` },
    });
    log.error("failed", { error: new Error(`bad salt=${SECRETS[2]}`) });
    const dump = JSON.stringify(entries);
    for (const secret of [...SECRETS, "03001234567", "4210112345671", "42101-1234567-1"]) {
      expect(dump, secret).not.toContain(secret);
    }
    expect(entries).toHaveLength(2);
  });

  it("respects the level", () => {
    const entries: LogEntry[] = [];
    const log = createLogger({ level: "warn", sink: (e) => entries.push(e) });
    log.debug("a");
    log.info("b");
    log.warn("c");
    log.error("d");
    expect(entries.map((e) => e.level)).toEqual(["warn", "error"]);
    const silent: LogEntry[] = [];
    createLogger({ level: "silent", sink: (e) => silent.push(e) }).error("x");
    expect(silent).toHaveLength(0);
  });
});

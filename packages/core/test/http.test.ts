import { execFileSync } from "node:child_process";
import {
  createServer as createHttpServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import { createServer as createHttpsServer } from "node:https";
import type { AddressInfo } from "node:net";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { HttpClient, PaisaKitError, createLogger, type LogEntry } from "@paisakit/core";

let server: Server;
let base: string;
let hits: { method: string; url: string; body: string }[] = [];
let handler: (req: IncomingMessage, res: ServerResponse) => void;

beforeAll(async () => {
  server = createHttpServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (c: Buffer) => chunks.push(c));
    req.on("end", () => {
      hits.push({
        method: req.method ?? "",
        url: req.url ?? "",
        body: Buffer.concat(chunks).toString(),
      });
      handler(req, res);
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(() => {
  hits = [];
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise<void>((r) => server.close(() => r()));
});

describe("HttpClient: timeouts and retries", () => {
  it("returns pending on timeout and does not retry a charge", async () => {
    handler = () => {
      /* never answer */
    };
    const client = new HttpClient({ timeoutMs: 150 });
    const result = await client.request({
      method: "POST",
      url: `${base}/charge`,
      json: { amount: "10.00" },
    });
    expect(result).toMatchObject({ outcome: "pending", reason: "timeout" });
    // Wait longer than any plausible retry delay, then confirm only one request ever arrived.
    await new Promise((r) => setTimeout(r, 400));
    expect(hits).toHaveLength(1);
  });

  it("returns pending when the body stalls after the headers", async () => {
    handler = (_req, res) => {
      res.writeHead(200, { "content-type": "application/json" });
      res.write('{"partial":');
      // never finish
    };
    const result = await new HttpClient({ timeoutMs: 150 }).request({
      method: "GET",
      url: `${base}/slow`,
    });
    expect(result).toMatchObject({ outcome: "pending", reason: "timeout" });
  });

  it("returns pending, not an error, when the connection fails", async () => {
    const result = await new HttpClient({ timeoutMs: 500 }).request({
      method: "POST",
      url: "http://127.0.0.1:1/charge",
    });
    expect(result).toMatchObject({ outcome: "pending", reason: "network" });
  });

  it("does not retry a 5xx response", async () => {
    handler = (_req, res) => {
      res.writeHead(503).end("busy");
    };
    const result = await new HttpClient().request({
      method: "POST",
      url: `${base}/refund`,
      json: {},
    });
    expect(result).toMatchObject({ outcome: "response", status: 503, ok: false, body: "busy" });
    await new Promise((r) => setTimeout(r, 200));
    expect(hits).toHaveLength(1);
  });

  it("does not follow redirects", async () => {
    handler = (_req, res) => {
      res.writeHead(302, { location: "http://127.0.0.1:1/elsewhere" }).end();
    };
    const result = await new HttpClient().request({
      method: "POST",
      url: `${base}/charge`,
      json: {},
    });
    expect(result).toMatchObject({ outcome: "response", status: 302 });
    expect(hits).toHaveLength(1);
  });
});

describe("HttpClient: requests", () => {
  it("sends JSON and form bodies with the right content type", async () => {
    handler = (req, res) => {
      res.writeHead(200, {
        "content-type": "application/json",
        "x-echo-type": String(req.headers["content-type"]),
      });
      res.end('{"ok":true}');
    };
    const client = new HttpClient({ headers: { "X-Default": "1" } });
    const json = await client.request({ method: "POST", url: `${base}/a`, json: { a: 1 } });
    expect(json).toMatchObject({
      outcome: "response",
      status: 200,
      ok: true,
      headers: { "x-echo-type": "application/json" },
    });
    expect(hits[0]?.body).toBe('{"a":1}');
    const form = await client.request({
      method: "POST",
      url: `${base}/b`,
      form: { a: "1 2", b: "&" },
    });
    expect(form).toMatchObject({ headers: { "x-echo-type": "application/x-www-form-urlencoded" } });
    expect(hits[1]?.body).toBe("a=1+2&b=%26");
  });

  it("logs without bodies, secrets or query strings", async () => {
    handler = (_req, res) => {
      res.writeHead(200).end("ok");
    };
    const entries: LogEntry[] = [];
    const logger = createLogger({ level: "debug", sink: (e) => entries.push(e) });
    await new HttpClient({ logger }).request({
      method: "POST",
      url: `${base}/charge?pp_Password=hunter2`,
      json: { password: "hunter2", cnic: "4210112345671" },
    });
    const dump = JSON.stringify(entries);
    expect(entries.length).toBeGreaterThan(0);
    expect(dump).not.toContain("hunter2");
    expect(dump).not.toContain("4210112345671");
  });
});

describe("HttpClient: certificate checking cannot be turned off", () => {
  it("rejects options that would weaken TLS", () => {
    for (const option of [
      "rejectUnauthorized",
      "insecure",
      "agent",
      "dispatcher",
      "ca",
      "strictSSL",
    ]) {
      expect(() => new HttpClient({ [option]: false } as never), option).toThrow(PaisaKitError);
    }
  });

  it("refuses HTTPS requests while NODE_TLS_REJECT_UNAUTHORIZED=0", async () => {
    const original = process.env["NODE_TLS_REJECT_UNAUTHORIZED"];
    process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = "0";
    try {
      await expect(
        new HttpClient().request({ method: "GET", url: "https://example.invalid/" }),
      ).rejects.toMatchObject({
        code: "CONFIG_ERROR",
      });
    } finally {
      if (original === undefined) delete process.env["NODE_TLS_REJECT_UNAUTHORIZED"];
      else process.env["NODE_TLS_REJECT_UNAUTHORIZED"] = original;
    }
  });

  it("only allows plain HTTP to loopback in sandbox", async () => {
    await expect(
      new HttpClient().request({ method: "GET", url: "http://example.com/" }),
    ).rejects.toMatchObject({
      code: "CONFIG_ERROR",
    });
    await expect(
      new HttpClient({ environment: "production" }).request({ method: "GET", url: `${base}/` }),
    ).rejects.toMatchObject({ code: "CONFIG_ERROR" });
    await expect(
      new HttpClient().request({ method: "GET", url: "ftp://127.0.0.1/" }),
    ).rejects.toMatchObject({
      code: "CONFIG_ERROR",
    });
  });

  it("validates urls and timeouts", async () => {
    expect(() => new HttpClient({ timeoutMs: 0 })).toThrow(PaisaKitError);
    expect(() => new HttpClient({ environment: "staging" as never })).toThrow(PaisaKitError);
    await expect(
      new HttpClient().request({ method: "GET", url: "not a url" }),
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
    });
  });

  describe("against a server with an untrusted certificate", () => {
    let dir: string | undefined;
    let tlsServer: ReturnType<typeof createHttpsServer> | undefined;
    let url = "";

    beforeAll(async () => {
      try {
        dir = mkdtempSync(join(tmpdir(), "paisakit-tls-"));
        // Generated at test time, so no private key is stored in the repository.
        execFileSync(
          "openssl",
          [
            "req",
            "-x509",
            "-newkey",
            "rsa:2048",
            "-nodes",
            "-keyout",
            "k.pem",
            "-out",
            "c.pem",
            "-days",
            "1",
            "-subj",
            "/CN=localhost",
          ],
          { cwd: dir, stdio: "ignore" },
        );
        tlsServer = createHttpsServer(
          { key: readFileSync(join(dir, "k.pem")), cert: readFileSync(join(dir, "c.pem")) },
          (_req, res) => {
            hits.push({ method: "TLS", url: "", body: "" });
            res.end("should never be reached");
          },
        );
        await new Promise<void>((r) => tlsServer!.listen(0, "127.0.0.1", r));
        url = `https://localhost:${(tlsServer.address() as AddressInfo).port}/`;
      } catch {
        tlsServer = undefined; // openssl missing: the test below fails loudly rather than skipping
      }
    });

    afterAll(async () => {
      if (tlsServer) {
        tlsServer.closeAllConnections();
        await new Promise<void>((r) => tlsServer!.close(() => r()));
      }
      if (dir) rmSync(dir, { recursive: true, force: true });
    });

    it("fails with TLS_ERROR and never sends the request", async () => {
      expect(tlsServer, "openssl is required to run this test").toBeDefined();
      await expect(
        new HttpClient({ timeoutMs: 3000 }).request({
          method: "POST",
          url,
          json: { amount: "1.00" },
        }),
      ).rejects.toMatchObject({
        code: "TLS_ERROR",
      });
      expect(hits.filter((h) => h.method === "TLS")).toHaveLength(0);
    });
  });
});

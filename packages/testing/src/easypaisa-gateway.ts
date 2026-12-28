import { generateKeyPairSync, sign, verify } from "node:crypto";
import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo, Socket } from "node:net";

/** An outcome the Easypaisa mock gateway can produce. */
export type MockEasypaisaOutcome =
  | "success"
  | "low_balance"
  | "no_account"
  | "system_error"
  | "invalid_store"
  | "not_paid"
  | "timeout"
  | "server_error"
  | "bad_signature"
  | "unsigned"
  | "wrong_order"
  | "wrapped"
  | "spaced";

/** One request the Easypaisa mock gateway received. */
export interface MockEasypaisaRequest {
  /** The path, such as `/initiate-ma-transaction`. */
  path: string;
  /** The value of the `Credentials` header. */
  credentials: string;
  /** The body exactly as received. */
  rawBody: string;
  /** The fields under `request`. */
  request: Record<string, unknown>;
}

/** Settings for the Easypaisa mock gateway. */
export interface MockEasypaisaOptions {
  /** The merchant's public key in PEM form, used to check request signatures. */
  merchantPublicKey: string;
  userName: string;
  password: string;
}

/** A running Easypaisa mock gateway. */
export interface MockEasypaisaGateway {
  /** Base URL to give the provider as `baseUrl`. */
  readonly url: string;
  /** The gateway's public key in PEM form, made fresh on every start. */
  readonly publicKey: string;
  /** Every request received, oldest first. */
  readonly requests: readonly MockEasypaisaRequest[];
  /** Chooses what the next calls answer. */
  setOutcome(outcome: MockEasypaisaOutcome): void;
  /** Stops the server. */
  close(): Promise<void>;
}

const CODES: Partial<Record<MockEasypaisaOutcome, string>> = {
  low_balance: "0013",
  no_account: "0014",
  system_error: "0001",
  invalid_store: "0006",
};

async function readText(req: IncomingMessage): Promise<string> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * Starts a local fake of Easypaisa's wallet payment and status endpoints. It copies the shape of the messages, not Easypaisa's behaviour.
 * @param options - The merchant's public key and API credentials.
 * @returns The running gateway. Call `close()` when done.
 */
export async function createMockEasypaisaGateway(
  options: MockEasypaisaOptions,
): Promise<MockEasypaisaGateway> {
  const keys = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const requests: MockEasypaisaRequest[] = [];
  const orders = new Map<string, number>();
  const sockets = new Set<Socket>();
  const expected = Buffer.from(`${options.userName}:${options.password}`).toString("base64");
  let outcome: MockEasypaisaOutcome = "success";

  const refusal = (entry: MockEasypaisaRequest, signature: string): string | undefined => {
    if (entry.credentials !== expected) return "0010";
    const signed = Buffer.from(JSON.stringify(entry.request), "utf8");
    const ok = verify(
      "sha256",
      signed,
      options.merchantPublicKey,
      Buffer.from(signature, "base64"),
    );
    return ok ? CODES[outcome] : "0024";
  };

  const initiate = (request: Record<string, unknown>, code: string | undefined) => {
    const orderId = String(request["orderId"]);
    if (!code) orders.set(orderId, Number(request["transactionAmount"]));
    return {
      orderId: outcome === "wrong_order" ? "SOMEONE-ELSE" : orderId,
      storeId: Number(request["storeId"]),
      transactionId: String(500000 + orders.size),
      transactionDateTime: "01/01/2027 10:00 AM",
      responseCode: code ?? "0000",
      responseDesc: code ? "REFUSED" : "SUCCESS",
    };
  };

  const inquire = (request: Record<string, unknown>, code: string | undefined) => {
    const orderId = String(request["orderId"]);
    const amount = orders.get(orderId);
    if (code || amount === undefined) {
      return { orderId, responseCode: code ?? "0003", responseDesc: "REFUSED" };
    }
    return {
      orderId: outcome === "wrong_order" ? "SOMEONE-ELSE" : orderId,
      accountNum: String(request["accountNum"]),
      storeId: Number(request["storeId"]),
      storeName: "Test Store",
      transactionStatus: outcome === "not_paid" ? "SOMETHING_ELSE" : "PAID",
      transactionAmount: amount,
      paymentMode: "MA",
      responseCode: "0000",
      responseDesc: "SUCCESS",
    };
  };

  const body = (fields: Record<string, unknown>, wrapped: boolean): string => {
    const signed = JSON.stringify(fields);
    const signature = sign("sha256", Buffer.from(signed, "utf8"), keys.privateKey);
    const value = outcome === "bad_signature" ? `${signed.slice(0, -1)},"extra":1}` : signed;
    const sent = outcome === "spaced" ? JSON.stringify(JSON.parse(value), null, 2) : value;
    const tail = outcome === "unsigned" ? "" : `"signature":"${signature.toString("base64")}"`;
    if (wrapped) return `{${tail ? `${tail},` : ""}"response":${sent}}`;
    return tail ? `${sent.slice(0, -1).trimEnd()},${tail}}` : sent;
  };

  const server = createServer((req, res) => {
    void (async () => {
      const rawBody = await readText(req);
      const parsed = JSON.parse(rawBody) as {
        request: Record<string, unknown>;
        signature: string;
      };
      const entry = {
        path: req.url ?? "",
        credentials: String(req.headers["credentials"] ?? ""),
        rawBody,
        request: parsed.request,
      };
      requests.push(entry);
      if (outcome === "timeout") return;
      if (outcome === "server_error") {
        res.writeHead(503).end("unavailable");
        return;
      }
      const code = refusal(entry, parsed.signature);
      const paying = entry.path.endsWith("/initiate-ma-transaction");
      const fields = paying ? initiate(entry.request, code) : inquire(entry.request, code);
      res.writeHead(200, { "content-type": "application/json" });
      res.end(body(fields, paying || outcome === "wrapped"));
    })().catch(() => res.writeHead(400).end());
  });

  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));

  return {
    url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
    publicKey: keys.publicKey.export({ type: "spki", format: "pem" }).toString(),
    requests,
    setOutcome(next) {
      outcome = next;
    },
    async close() {
      for (const socket of sockets) socket.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}

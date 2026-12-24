import { createServer, type IncomingMessage } from "node:http";
import type { AddressInfo, Socket } from "node:net";

/** An outcome the UBL mock gateway can produce. */
export type MockUblOutcome =
  | "success"
  | "declined"
  | "cancelled"
  | "pending"
  | "timeout"
  | "server_error"
  | "wrong_order"
  | "wrong_amount";

/** One request the UBL mock gateway received. */
export interface MockUblRequest {
  /** The root key of the body, such as `Registration`. */
  operation: string;
  /** The fields under that key. */
  payload: Record<string, unknown>;
}

/** A running UBL mock gateway. */
export interface MockUblGateway {
  /** Base URL to give the provider as `baseUrl`. */
  readonly url: string;
  /** Every request received, oldest first. */
  readonly requests: readonly MockUblRequest[];
  /** Chooses what the next calls answer. */
  setOutcome(outcome: MockUblOutcome): void;
  /** Stops the server. */
  close(): Promise<void>;
}

const CODES: Partial<Record<MockUblOutcome, string>> = {
  declined: "51",
  cancelled: "6824",
  pending: "210",
};

async function readJson(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  return JSON.parse(Buffer.concat(chunks).toString("utf8")) as Record<string, unknown>;
}

/**
 * Starts a local fake of the UBL gateway's JSON endpoint. It copies the shape of the requests and responses, not the bank's behaviour.
 * @returns The running gateway. Call `close()` when done.
 */
export async function createMockUblGateway(): Promise<MockUblGateway> {
  const requests: MockUblRequest[] = [];
  const orders = new Map<string, { orderId: string; amount: string }>();
  const sockets = new Set<Socket>();
  let outcome: MockUblOutcome = "success";
  let url = "";

  const answer = (operation: string, payload: Record<string, unknown>): Record<string, unknown> => {
    const code = CODES[outcome] ?? "0";
    if (operation === "Registration") {
      const id = String(100000000000 + orders.size + 1);
      orders.set(id, { orderId: String(payload["OrderID"]), amount: String(payload["Amount"]) });
      return { ResponseCode: code, TransactionID: id, PaymentPortal: `${url}/portal` };
    }
    if (operation === "Refund" && code !== "0") {
      return { ResponseCode: code, ResponseDescription: "Not approved" };
    }
    const order = orders.get(String(payload["TransactionID"]));
    if (!order) return { ResponseCode: "6000", ResponseDescription: "Unknown transaction" };
    if (code !== "0") return { ResponseCode: code, ResponseDescription: "Not approved" };
    const amount = outcome === "wrong_amount" ? "1.00" : order.amount;
    return {
      ResponseCode: "0",
      ApprovalCode: "000000",
      OrderID: outcome === "wrong_order" ? "SOMEONE-ELSE" : order.orderId,
      Amount: { Value: `${amount}0` },
    };
  };

  const server = createServer((req, res) => {
    void (async () => {
      const body = await readJson(req);
      const [operation = ""] = Object.keys(body);
      const payload = (body[operation] ?? {}) as Record<string, unknown>;
      requests.push({ operation, payload });
      if (outcome === "timeout") return;
      if (outcome === "server_error") {
        res.writeHead(503).end("unavailable");
        return;
      }
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ Transaction: answer(operation, payload) }));
    })().catch(() => res.writeHead(400).end());
  });

  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  return {
    url,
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

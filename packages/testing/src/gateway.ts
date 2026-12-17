import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { Socket } from "node:net";
import { hmac, Money } from "@paisakit/core";

export const MOCK_SCENARIOS = [
  "success",
  "failure",
  "cancel",
  "timeout",
  "tampered_hash",
  "duplicate_callback",
] as const;

/** An outcome the mock gateway can produce. */
export type MockScenario = (typeof MOCK_SCENARIOS)[number];

export const DEFAULT_MOCK_SECRET = "mock-gateway-secret-not-real";

/**
 * Signs fields with the `example` provider's callback rule: sorted values joined with `&`, HMAC-SHA256, upper-case hex.
 * @param fields - The fields to sign. `hash` and empty values are left out.
 * @param secret - The gateway secret.
 * @returns The signature.
 */
export function signMockFields(fields: Record<string, string>, secret: string): string {
  const message = Object.keys(fields)
    .filter((name) => name !== "hash" && (fields[name] ?? "") !== "")
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))
    .map((name) => fields[name])
    .join("&");
  return hmac("sha256", secret, message, "hex-upper");
}

/** An order known to the mock gateway. */
export interface MockOrder {
  orderId: string;
  amount: string;
  callbackUrl: string | undefined;
  scenario: MockScenario | undefined;
  transactionId: string;
}

/** A request the mock gateway received. */
export interface RecordedRequest {
  method: string;
  path: string;
  body: Record<string, unknown>;
  scenario: MockScenario | undefined;
}

/** One callback the mock gateway sent to the merchant. */
export interface CallbackDelivery {
  /** HTTP status the merchant's callback endpoint answered with. */
  status: number;
  body: string;
  fields: Record<string, string>;
}

/** Options for createMockGateway. */
export interface MockGatewayOptions {
  secret?: string;
  defaultScenario?: MockScenario;
  /** Port to listen on. 0 picks a free port. */
  port?: number;
}

/** A running mock gateway and the controls to drive it from a test. */
export interface MockGateway {
  /** Base URL, for example `http://127.0.0.1:41233`. */
  readonly url: string;
  readonly secret: string;
  /** Every request the gateway has received. */
  readonly requests: readonly RecordedRequest[];
  setDefaultScenario(scenario: MockScenario): void;
  setScenario(orderId: string, scenario: MockScenario): void;
  /** Number of charge requests received, for asserting that a charge is never retried. */
  chargeCount(orderId?: string): number;
  /** Simulates the provider calling the merchant's callback URL. Sends the callback once, twice for `duplicate_callback`, and not at all for `timeout`. */
  sendCallback(orderId: string, callbackUrl?: string): Promise<CallbackDelivery[]>;
  /** The signed fields the provider would send for this order's current scenario. */
  callbackFields(orderId: string): Record<string, string>;
  reset(): void;
  close(): Promise<void>;
}

function isScenario(value: unknown): value is MockScenario {
  return typeof value === "string" && (MOCK_SCENARIOS as readonly string[]).includes(value);
}

/**
 * Starts a fake provider server on localhost. The outcome is chosen per request (header `x-mock-scenario` or body `scenario`), per order, or as a default for the whole gateway.
 * @param options - The secret, default scenario and port.
 * @returns The running gateway. Call `close()` when done.
 */
export async function createMockGateway(options: MockGatewayOptions = {}): Promise<MockGateway> {
  const secret = options.secret ?? DEFAULT_MOCK_SECRET;
  let defaultScenario: MockScenario = options.defaultScenario ?? "success";
  const orders = new Map<string, MockOrder>();
  const requests: RecordedRequest[] = [];
  const sockets = new Set<Socket>();
  let counter = 0;

  const scenarioOf = (order: MockOrder, override?: MockScenario): MockScenario =>
    override ?? order.scenario ?? defaultScenario;

  const outcomeFields = (order: MockOrder, scenario: MockScenario): Record<string, string> => {
    const base: Record<string, string> = { orderId: order.orderId, amount: order.amount };
    switch (scenario) {
      case "failure":
        base["status"] = "failed";
        base["responseCode"] = "51";
        break;
      case "cancel":
        base["status"] = "cancelled";
        base["responseCode"] = "17";
        break;
      default:
        base["status"] = "success";
        base["responseCode"] = "00";
        base["transactionId"] = order.transactionId;
    }
    const hash = signMockFields(base, secret);

    base["hash"] =
      scenario === "tampered_hash" ? `${hash.slice(0, -1)}${hash.endsWith("0") ? "1" : "0"}` : hash;
    return base;
  };

  const register = (
    orderId: string,
    amount: string,
    callbackUrl?: string,
    scenario?: MockScenario,
  ): MockOrder => {
    const existing = orders.get(orderId);
    const order: MockOrder = {
      orderId,
      amount,
      callbackUrl: callbackUrl ?? existing?.callbackUrl,
      scenario: scenario ?? existing?.scenario,
      transactionId: existing?.transactionId ?? `MOCKTXN${String(++counter).padStart(6, "0")}`,
    };
    orders.set(orderId, order);
    return order;
  };

  const json = (res: ServerResponse, status: number, payload: unknown) => {
    res.writeHead(status, { "content-type": "application/json" });
    res.end(JSON.stringify(payload));
  };

  const readBody = async (req: IncomingMessage): Promise<Record<string, unknown>> => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    const text = Buffer.concat(chunks).toString("utf8");
    if (!text) return {};
    try {
      const parsed: unknown = JSON.parse(text);
      return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  };

  const respondWithOutcome = (res: ServerResponse, order: MockOrder, scenario: MockScenario) => {
    if (scenario === "timeout") return;
    json(res, 200, outcomeFields(order, scenario));
  };

  const server: Server = createServer((req, res) => {
    void (async () => {
      try {
        const url = new URL(req.url ?? "/", "http://mock.local");
        const method = req.method ?? "GET";
        const body = method === "GET" ? {} : await readBody(req);
        const headerScenario = req.headers["x-mock-scenario"];
        const asked = isScenario(body["scenario"])
          ? body["scenario"]
          : isScenario(headerScenario)
            ? headerScenario
            : undefined;
        requests.push({ method, path: url.pathname, body, scenario: asked });

        if (method === "POST" && url.pathname === "/api/orders") {
          const orderId = String(body["orderId"] ?? "");
          if (!orderId) return json(res, 400, { error: "orderId required" });
          const amount = Money.fromMajor(String(body["amount"] ?? "")).toDecimalString();
          const callbackUrl =
            typeof body["callbackUrl"] === "string" ? body["callbackUrl"] : undefined;
          const order = register(orderId, amount, callbackUrl, asked);
          return json(res, 201, {
            orderId,
            paymentUrl: `${gateway.url}/pay/${encodeURIComponent(order.orderId)}`,
          });
        }

        if (method === "POST" && url.pathname === "/api/charge") {
          const orderId = String(body["orderId"] ?? "");
          if (!orderId) return json(res, 400, { error: "orderId required" });
          const amount = Money.fromMajor(String(body["amount"] ?? "")).toDecimalString();
          const order = register(orderId, amount, undefined, asked);
          return respondWithOutcome(res, order, scenarioOf(order, asked));
        }

        const status = /^\/api\/status\/([^/]+)$/.exec(url.pathname);
        if (method === "GET" && status) {
          const order = orders.get(decodeURIComponent(status[1] as string));
          if (!order) return json(res, 404, { error: "unknown order" });
          return respondWithOutcome(res, order, scenarioOf(order, asked));
        }

        json(res, 404, { error: "not found" });
      } catch (error) {
        json(res, 400, { error: error instanceof Error ? error.message : "bad request" });
      }
    })();
  });

  server.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port ?? 0, "127.0.0.1", resolve);
  });
  const { port } = server.address() as AddressInfo;

  const gateway: MockGateway = {
    url: `http://127.0.0.1:${port}`,
    secret,
    requests,
    setDefaultScenario(scenario) {
      defaultScenario = scenario;
    },
    setScenario(orderId, scenario) {
      const order = orders.get(orderId);
      if (!order) throw new Error(`Unknown order ${orderId}. Create it first.`);
      order.scenario = scenario;
    },
    chargeCount(orderId) {
      return requests.filter(
        (r) =>
          r.method === "POST" &&
          r.path === "/api/charge" &&
          (orderId === undefined || r.body["orderId"] === orderId),
      ).length;
    },
    callbackFields(orderId) {
      const order = orders.get(orderId);
      if (!order) throw new Error(`Unknown order ${orderId}`);
      return outcomeFields(order, scenarioOf(order));
    },
    async sendCallback(orderId, callbackUrl) {
      const order = orders.get(orderId);
      if (!order) throw new Error(`Unknown order ${orderId}`);
      const target = callbackUrl ?? order.callbackUrl;
      if (!target) throw new Error(`Order ${orderId} has no callback URL`);
      const scenario = scenarioOf(order);
      if (scenario === "timeout") return [];
      const fields = outcomeFields(order, scenario);
      const times = scenario === "duplicate_callback" ? 2 : 1;
      const deliveries: CallbackDelivery[] = [];
      for (let i = 0; i < times; i++) {
        const response = await fetch(target, {
          method: "POST",
          headers: { "content-type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams(fields).toString(),
        });
        deliveries.push({ status: response.status, body: await response.text(), fields });
      }
      return deliveries;
    },
    reset() {
      orders.clear();
      requests.length = 0;
      defaultScenario = options.defaultScenario ?? "success";
    },
    async close() {
      for (const socket of sockets) socket.destroy();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
  return gateway;
}

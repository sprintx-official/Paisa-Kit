import "reflect-metadata";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import { Module, type DynamicModule, type INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { Money, createCallbackHandler, type CallbackHandler } from "@paisakit/core";
import { PaisaKitModule } from "@paisakit/nestjs";
import { createMockUblGateway, type MockUblGateway } from "@paisakit/testing";
import { createUblProvider } from "@paisakit/ubl";

let gateway: MockUblGateway;
const apps: INestApplication[] = [];

beforeAll(async () => {
  gateway = await createMockUblGateway();
});

afterAll(async () => {
  await Promise.all(apps.map((app) => app.close()));
  await gateway.close();
});

const provider = () =>
  createUblProvider({
    customer: "Test Customer",
    userName: "test-user",
    password: "test-password-not-real",
    baseUrl: gateway.url,
  });

async function boot(returnModule: DynamicModule, bodyParser = true): Promise<string> {
  class AppModule {}
  Module({ imports: [returnModule] })(AppModule);
  const app = await NestFactory.create(AppModule, { logger: false, bodyParser });
  apps.push(app);
  await app.listen(0, "127.0.0.1");
  return `http://127.0.0.1:${((app.getHttpServer() as Server).address() as AddressInfo).port}`;
}

async function payAndReturn(base: string): Promise<Response> {
  const checkout = await provider().createCheckout({
    orderId: "ORD-1",
    amount: Money.fromMajor("10"),
    returnUrl: "https://shop.example/payments/return",
  });
  const signed = new URL(String(gateway.requests.at(-1)?.payload["ReturnPath"]));
  return fetch(`${base}/payments/return${signed.search}`, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ TransactionID: checkout.providerTransactionId ?? "" }).toString(),
    redirect: "manual",
  });
}

const handlerWith = (onPayment: () => void): CallbackHandler =>
  createCallbackHandler({
    provider: provider(),
    onPayment,
    redirectTo: (payment) => `/done/${payment?.status ?? "problem"}`,
  });

describe("NestJS adapter", () => {
  it.each([true, false])("handles the return with body parser %s", async (bodyParser) => {
    const onPayment = vi.fn();
    const base = await boot(
      PaisaKitModule.forReturn({ path: "payments/return", handler: handlerWith(onPayment) }),
      bodyParser,
    );
    const response = await payAndReturn(base);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/done/paid");
    expect(onPayment).toHaveBeenCalledTimes(1);
  });

  it("builds the handler from injected services", async () => {
    const saved = vi.fn();
    class Orders {
      save = saved;
    }
    class OrdersModule {}
    Module({ providers: [Orders], exports: [Orders] })(OrdersModule);
    const base = await boot(
      PaisaKitModule.forReturnAsync({
        path: "payments/return",
        imports: [OrdersModule],
        inject: [Orders],
        useFactory: (orders: Orders) => handlerWith(() => orders.save()),
      }),
    );
    expect((await payAndReturn(base)).status).toBe(303);
    expect(saved).toHaveBeenCalledTimes(1);
  });
});

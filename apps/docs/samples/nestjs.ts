import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { createCallbackHandler } from "@paisakit/core";
import { PaisaKitModule } from "@paisakit/nestjs";
import { saveOrder, ubl } from "./shop.js";

const handler = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrder(payment),
  redirectTo: (payment) =>
    payment ? `/orders/${payment.orderId}` : "/payment-problem",
});

@Module({
  imports: [
    PaisaKitModule.forReturn({
      path: "payments/return",
      handler,
    }),
  ],
})
class AppModule {}

const app = await NestFactory.create(AppModule);
await app.listen(3000);

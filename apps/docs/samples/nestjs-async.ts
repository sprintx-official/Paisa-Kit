import { Injectable, Module } from "@nestjs/common";
import { createCallbackHandler } from "@paisakit/core";
import type { VerifiedPayment } from "@paisakit/core";
import { PaisaKitModule } from "@paisakit/nestjs";
import { saveOrder, ubl } from "./shop.js";

@Injectable()
class Orders {
  save(payment: VerifiedPayment) {
    saveOrder(payment);
  }
}

@Module({ providers: [Orders], exports: [Orders] })
class OrdersModule {}

@Module({
  imports: [
    PaisaKitModule.forReturnAsync({
      path: "payments/return",
      imports: [OrdersModule],
      inject: [Orders],
      useFactory: (orders: Orders) =>
        createCallbackHandler({
          provider: ubl,
          onPayment: (payment) => orders.save(payment),
        }),
    }),
  ],
})
export class PaymentsModule {}

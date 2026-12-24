require("reflect-metadata");
const { Module } = require("@nestjs/common");
const { NestFactory } = require("@nestjs/core");
const { createCallbackHandler } = require("@paisakit/core");
const { PaisaKitModule } = require("@paisakit/nestjs");
const { saveOrder, ubl } = require("./shop.cjs");

const handler = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrder(payment),
  redirectTo: (payment) =>
    payment ? `/orders/${payment.orderId}` : "/payment-problem",
});

class AppModule {}
Module({
  imports: [
    PaisaKitModule.forReturn({
      path: "payments/return",
      handler,
    }),
  ],
})(AppModule);

async function main() {
  const app = await NestFactory.create(AppModule);
  await app.listen(3000);
}

main();

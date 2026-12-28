import "reflect-metadata";
import { Module } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { PaisaKitModule } from "@paisakit/nestjs";
import { appUrl, handle } from "./payments.js";
import { ShopController } from "./shop.controller.js";
import { WalletController } from "./wallet.controller.js";

@Module({
  imports: [PaisaKitModule.forReturn({ path: "return", handler: handle })],
  controllers: [ShopController, WalletController],
})
class AppModule {}

const app = await NestFactory.create(AppModule);
await app.listen(Number(new URL(appUrl).port || 3000));
process.stdout.write(`Open ${appUrl}\n`);

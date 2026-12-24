# @paisakit/nestjs

PaisaKit adapter for NestJS 11 and 12 on the Express platform.

```ts
import { PaisaKitModule, sendToPayment } from "@paisakit/nestjs";

@Module({
  imports: [PaisaKitModule.forReturn({ path: "payments/return", handler: handle })],
})
export class AppModule {}
```

Use `PaisaKitModule.forReturnAsync` to build the handler from your own services. In a checkout route, call `sendToPayment(res, checkout.redirect)`. Fastify is not supported.

A runnable app is in `apps/nestjs-example` in the repository.

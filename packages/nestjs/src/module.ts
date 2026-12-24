import { All, Controller, Inject, Module, Next, Req, Res } from "@nestjs/common";
import type { DynamicModule, ModuleMetadata, Type } from "@nestjs/common";
import type { CallbackHandler } from "@paisakit/core";
import { paymentReturn, type PaymentReturnOptions } from "@paisakit/express";

/** Settings for PaisaKitModule.forReturn. */
export interface PaisaKitReturnOptions extends PaymentReturnOptions {
  /** The route that receives the callback, such as `payments/ubl/return`. */
  path: string;
  /** The handler from `createCallbackHandler`. */
  handler: CallbackHandler;
}

/** Settings for PaisaKitModule.forReturnAsync, for a handler built from your own services. */
export interface PaisaKitReturnAsyncOptions extends PaymentReturnOptions {
  /** The route that receives the callback. */
  path: string;
  /** Modules that provide the services listed in `inject`. */
  imports?: ModuleMetadata["imports"];
  /** Services passed to `useFactory`, in order. */
  inject?: (string | symbol | Type)[];
  /** Builds the handler from the injected services. */
  useFactory: (...services: never[]) => CallbackHandler | Promise<CallbackHandler>;
}

type ExpressArguments = Parameters<ReturnType<typeof paymentReturn>>;

function returnController(token: symbol, path: string, options: PaymentReturnOptions): Type {
  class PaisaKitReturnController {
    readonly #route: ReturnType<typeof paymentReturn>;

    constructor(handler: CallbackHandler) {
      this.#route = paymentReturn(handler, options);
    }

    handle(...args: ExpressArguments): void {
      void this.#route(...args);
    }
  }
  const prototype = PaisaKitReturnController.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(prototype, "handle") as PropertyDescriptor;
  Inject(token)(PaisaKitReturnController, undefined, 0);
  Req()(prototype, "handle", 0);
  Res()(prototype, "handle", 1);
  Next()(prototype, "handle", 2);
  All()(prototype, "handle", descriptor);
  Controller(path)(PaisaKitReturnController);
  return PaisaKitReturnController;
}

/** Adds a payment callback route to a NestJS application running on the Express platform. */
export class PaisaKitModule {
  /**
   * Registers the route with a ready handler.
   * @param options - The path, the handler and an optional body size limit.
   * @returns The module to add to `imports`.
   */
  static forReturn(options: PaisaKitReturnOptions): DynamicModule {
    const { path, handler, ...rest } = options;
    return PaisaKitModule.forReturnAsync({ ...rest, path, useFactory: () => handler });
  }

  /**
   * Registers the route with a handler built from your own services.
   * @param options - The path, the services to inject and the factory that builds the handler.
   * @returns The module to add to `imports`.
   */
  static forReturnAsync(options: PaisaKitReturnAsyncOptions): DynamicModule {
    const token = Symbol("paisakit-handler");
    const { path, imports = [], inject = [], useFactory, ...rest } = options;
    return {
      module: PaisaKitModule,
      imports,
      controllers: [returnController(token, path, rest)],
      providers: [{ provide: token, useFactory, inject }],
    };
  }
}

Module({})(PaisaKitModule);

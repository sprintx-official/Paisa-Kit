import {
  createCallbackHandler,
  createLogger,
} from "@paisakit/core";
import { saveOrder, ubl } from "./shop.js";

export const handle = createCallbackHandler({
  provider: ubl,
  onPayment: (payment) => saveOrder(payment),
  logger: createLogger({ level: "info" }),
});

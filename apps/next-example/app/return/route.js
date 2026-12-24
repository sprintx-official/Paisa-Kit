import { paymentReturn } from "@paisakit/next";
import { payments } from "../../lib/payments.js";

const route = (request) => paymentReturn(payments().handle)(request);

export const GET = route;
export const POST = route;

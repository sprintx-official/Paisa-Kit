import { readFileSync } from "node:fs";
import path from "node:path";
import type { Logo } from "@/components/framework-logo";

type Range = [from: string, to?: string];

interface Variant {
  label: string;
  file: string;
  lang: string;
  code: string;
  highlight: number[];
}

interface Tab {
  label: string;
  icon?: Logo;
  variants: Variant[];
}

const read = (file: string) =>
  readFileSync(path.join(process.cwd(), "samples", file), "utf8").trimEnd();

function linesBetween(code: string, [from, to = from]: Range) {
  const rows = code.split("\n");
  const start = rows.findIndex((row) => row.includes(from));
  const end = rows.findIndex((row, index) => index >= start && row.includes(to));
  if (start < 0 || end < 0) throw new Error(`No lines from "${from}" to "${to}"`);
  return Array.from({ length: end - start + 1 }, (_, index) => start + index + 1);
}

function variant(label: string, file: string, sample: string, range?: Range): Variant {
  const code = read(sample);
  return {
    label,
    file,
    lang: sample.endsWith(".cjs") ? "js" : "ts",
    code,
    highlight: range ? linesBetween(code, range) : [],
  };
}

const provider: Tab = {
  label: "Provider",
  variants: [variant("ESM", "shop.ts", "shop.ts"), variant("CommonJS", "shop.cjs", "shop.cjs")],
};

const express: Tab = {
  label: "Express",
  icon: "express",
  variants: [
    variant("ESM", "server.ts", "express.ts", ["app.all("]),
    variant("CommonJS", "server.cjs", "express-commonjs.cjs", ["app.all("]),
  ],
};

const next: Tab = {
  label: "Next.js",
  icon: "next",
  variants: [variant("ESM", "app/checkout/route.ts", "next.ts", ["export const POST"])],
};

const nest: Tab = {
  label: "NestJS",
  icon: "nest",
  variants: [
    variant("ESM", "main.ts", "nestjs.ts", ["PaisaKitModule.forReturn(", "}),"]),
    variant("CommonJS", "main.cjs", "nestjs-commonjs.cjs", ["PaisaKitModule.forReturn(", "}),"]),
  ],
};

const checkout: Tab = {
  label: "Checkout",
  variants: [variant("ESM", "checkout.ts", "checkout.ts", ["const checkout", "});"])],
};

export const sampleSets: Record<string, Tab[]> = {
  home: [checkout, express, next, nest],
  provider: [provider],
  routes: [express, next, nest],
  express: [express],
  nestjs: [nest],
  nestjsAsync: [
    { label: "NestJS", variants: [variant("ESM", "payments.module.ts", "nestjs-async.ts")] },
  ],
  nestjsCheckout: [
    {
      label: "Checkout",
      variants: [variant("ESM", "checkout.controller.ts", "nestjs-checkout.ts")],
    },
  ],
  nextReturn: [
    {
      label: "Return",
      variants: [variant("ESM", "app/payments/return/route.ts", "next-return.ts")],
    },
  ],
  nextCheckout: [
    {
      label: "Checkout",
      variants: [variant("ESM", "app/checkout/route.ts", "next-checkout.ts")],
    },
  ],
  errors: [{ label: "Errors", variants: [variant("ESM", "checkout.ts", "errors.ts")] }],
  money: [{ label: "Money", variants: [variant("ESM", "money.ts", "money.ts")] }],
  logger: [{ label: "Logger", variants: [variant("ESM", "payments.ts", "logger.ts")] }],
  fakeServer: [{ label: "Fake server", variants: [variant("ESM", "fake.ts", "fake-server.ts")] }],
  fakeUbl: [{ label: "Fake UBL", variants: [variant("ESM", "fake-ubl.ts", "fake-ubl.ts")] }],
  fakeEasypaisa: [
    {
      label: "Fake Easypaisa",
      variants: [variant("ESM", "fake-easypaisa.ts", "fake-easypaisa.ts")],
    },
  ],
  easypaisaSetup: [
    { label: "Provider", variants: [variant("ESM", "easypaisa-setup.ts", "easypaisa-setup.ts")] },
  ],
  easypaisaPay: [{ label: "Payment", variants: [variant("ESM", "pay.ts", "easypaisa-pay.ts")] }],
  easypaisaStatus: [
    { label: "Status", variants: [variant("ESM", "confirm.ts", "easypaisa-status.ts")] },
  ],
  ublSetup: [{ label: "Provider", variants: [variant("ESM", "shop.ts", "ubl-setup.ts")] }],
  ublCheckout: [
    { label: "Checkout", variants: [variant("ESM", "checkout.ts", "ubl-checkout.ts")] },
  ],
  ublReturn: [{ label: "Return", variants: [variant("ESM", "return.ts", "ubl-return.ts")] }],
  ublRefund: [{ label: "Refund", variants: [variant("ESM", "refund.ts", "ubl-refund.ts")] }],
};

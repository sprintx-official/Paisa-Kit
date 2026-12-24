import { readFileSync } from "node:fs";
import path from "node:path";
import type { Logo } from "@/components/framework-logo";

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

function variant(label: string, file: string, sample: string, highlight: number[] = []): Variant {
  return {
    label,
    file,
    lang: sample.endsWith(".cjs") ? "js" : "ts",
    code: read(sample),
    highlight,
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
    variant("ESM", "server.ts", "express.ts", [15]),
    variant("CommonJS", "server.cjs", "express-commonjs.cjs", [21]),
  ],
};

const next: Tab = {
  label: "Next.js",
  icon: "next",
  variants: [variant("ESM", "route.ts", "next.ts", [11])],
};

const nest: Tab = {
  label: "NestJS",
  icon: "nest",
  variants: [
    variant("ESM", "main.ts", "nestjs.ts", [16, 17, 18, 19]),
    variant("CommonJS", "main.cjs", "nestjs-commonjs.cjs", [17, 18, 19, 20]),
  ],
};

const checkout: Tab = {
  label: "Checkout",
  variants: [variant("ESM", "checkout.ts", "checkout.ts", [10, 11, 12, 13, 14])],
};

export const sampleSets: Record<string, Tab[]> = {
  home: [checkout, express, next, nest],
  provider: [provider],
  routes: [express, next, nest],
  express: [express],
  nestjs: [nest],
  nestjsAsync: [
    { label: "NestJS", variants: [variant("ESM", "payments.module.ts", "nestjs-async.ts", [])] },
  ],
  nextReturn: [
    {
      label: "Return",
      variants: [variant("ESM", "app/payments/return/route.ts", "next-return.ts", [])],
    },
  ],
  nextCheckout: [
    {
      label: "Checkout",
      variants: [variant("ESM", "app/checkout/route.ts", "next-checkout.ts", [])],
    },
  ],
  errors: [{ label: "Errors", variants: [variant("ESM", "checkout.ts", "errors.ts", [])] }],
  money: [{ label: "Money", variants: [variant("ESM", "money.ts", "money.ts", [])] }],
  logger: [{ label: "Logger", variants: [variant("ESM", "payments.ts", "logger.ts", [])] }],
  fakeServer: [
    { label: "Fake server", variants: [variant("ESM", "fake.ts", "fake-server.ts", [])] },
  ],
  fakeUbl: [{ label: "Fake UBL", variants: [variant("ESM", "fake-ubl.ts", "fake-ubl.ts", [])] }],
  ublSetup: [{ label: "Provider", variants: [variant("ESM", "shop.ts", "ubl-setup.ts", [])] }],
  ublCheckout: [
    { label: "Checkout", variants: [variant("ESM", "checkout.ts", "ubl-checkout.ts", [])] },
  ],
  ublReturn: [{ label: "Return", variants: [variant("ESM", "return.ts", "ubl-return.ts", [])] }],
  ublRefund: [{ label: "Refund", variants: [variant("ESM", "refund.ts", "ubl-refund.ts", [])] }],
};

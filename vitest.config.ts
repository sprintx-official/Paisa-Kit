import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      "@paisakit/core": src("./packages/core/src/index.ts"),
      "@paisakit/testing": src("./packages/testing/src/index.ts"),
      "@paisakit/ubl": src("./packages/ubl/src/index.ts"),
      "@paisakit/easypaisa": src("./packages/easypaisa/src/index.ts"),
      "@paisakit/express": src("./packages/express/src/index.ts"),
      "@paisakit/next": src("./packages/next/src/index.ts"),
      "@paisakit/nestjs": src("./packages/nestjs/src/index.ts"),
    },
  },
  test: {
    include: ["packages/*/test/**/*.test.ts"],
    testTimeout: 15_000,
  },
});

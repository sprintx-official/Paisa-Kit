import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const src = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  resolve: {
    // Tests run against source, so no build step is needed first.
    alias: {
      "@paisakit/core": src("./packages/core/src/index.ts"),
      "@paisakit/testing": src("./packages/testing/src/index.ts"),
    },
  },
  test: {
    include: ["packages/*/test/**/*.test.ts"],
    testTimeout: 15_000,
  },
});

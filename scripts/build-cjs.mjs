import { spawnSync } from "node:child_process";
import { readdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const tsc = path.join("node_modules", "typescript", "bin", "tsc");

for (const name of readdirSync("packages")) {
  const root = path.join("packages", name);
  const outDir = path.join(root, "dist", "cjs");
  const options = {
    "--module": "commonjs",
    "--moduleResolution": "bundler",
    "--verbatimModuleSyntax": "false",
    "--composite": "false",
    "--declarationMap": "false",
    "--sourceMap": "false",
    "--outDir": outDir,
  };
  const args = [tsc, "-p", path.join(root, "tsconfig.json"), ...Object.entries(options).flat()];
  const result = spawnSync(process.execPath, args, { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
  writeFileSync(path.join(outDir, "package.json"), '{ "type": "commonjs" }\n');
}

#!/usr/bin/env node
// Usage: node spec/runner/run.mjs [specDir]
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { runSpec } from "./lib.mjs";

const specDir = resolve(process.argv[2] ?? resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const results = runSpec(specDir);

for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.provider}/${r.id}`);
  for (const p of r.problems) console.log(`        ${p}`);
}
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} spec examples passed`);
if (results.length === 0) {
  console.log("No examples found.");
  process.exit(1);
}
process.exit(failed ? 1 : 0);

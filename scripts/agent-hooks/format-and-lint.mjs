import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

let file;
try {
  file = JSON.parse(readFileSync(0, "utf8")).tool_input?.file_path;
} catch {
  process.exit(0);
}
if (typeof file !== "string" || file.includes("node_modules")) process.exit(0);

const relative = path.relative(process.cwd(), path.resolve(file));
if (relative.startsWith("..") || path.isAbsolute(relative)) process.exit(0);

const run = (args) => spawnSync("pnpm", ["exec", ...args], { encoding: "utf8", shell: true });

if (/\.(ts|mts|js|mjs|json|md|yml|yaml)$/.test(file)) {
  run(["prettier", "--write", file]);
}

if (/\.(ts|mts|js|mjs)$/.test(file)) {
  const result = run(["eslint", file]);
  const output = `${result.stdout}${result.stderr}`.trim();
  if (result.status !== 0 && output) {
    console.error(output);
    process.exit(2);
  }
}

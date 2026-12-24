import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

let failed = false;

for (const name of readdirSync("packages")) {
  const root = path.resolve("packages", name);
  const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  const require = createRequire(path.join(root, "package.json"));
  try {
    const required = Object.keys(require(manifest.name)).sort();
    const entry = path.join(root, manifest.exports["."].import.default);
    const imported = Object.keys(await import(pathToFileURL(entry).href)).sort();
    if (required.join() !== imported.join()) {
      throw new Error(`exports differ: require [${required}] import [${imported}]`);
    }
    process.stdout.write(`ok   ${manifest.name} (${imported.length} exports)\n`);
  } catch (error) {
    failed = true;
    process.stdout.write(`FAIL ${manifest.name}: ${error.message}\n`);
  }
}

process.exit(failed ? 1 : 0);

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const tag = process.argv[2];
if (!tag) {
  console.error("Usage: node scripts/check-release-tag.mjs <tag>, for example v0.1.0");
  process.exit(1);
}

const packagesDir = "packages";
const versions = new Map();
for (const entry of readdirSync(packagesDir, { withFileTypes: true })) {
  if (!entry.isDirectory()) continue;
  const manifest = JSON.parse(readFileSync(join(packagesDir, entry.name, "package.json"), "utf8"));
  if (manifest.private) continue;
  versions.set(manifest.name, manifest.version);
}

const distinct = new Set(versions.values());
const problems = [];

if (!versions.size) problems.push("no publishable packages found");
if (distinct.size > 1) {
  problems.push(
    `packages do not share one version: ${[...versions].map(([n, v]) => `${n}@${v}`).join(", ")}`,
  );
}
const [version] = distinct;
if (distinct.size === 1 && tag !== `v${version}`) {
  problems.push(`tag ${tag} does not match package version v${version}`);
}
if (distinct.size === 1 && version === "0.0.0") {
  problems.push("version is still 0.0.0, run the version step first");
}

if (problems.length) {
  console.error("\nRelease check failed:\n");
  for (const problem of problems) console.error(`  ${problem}`);
  console.error("");
  process.exit(1);
}
console.log(`Release check passed: ${tag} for ${versions.size} packages`);

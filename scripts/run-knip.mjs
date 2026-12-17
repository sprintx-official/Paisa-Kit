import { spawnSync } from "node:child_process";
import path from "node:path";

const bin = path.join(process.cwd(), "node_modules", "knip", "bin", "knip.js");
const result = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], {
  stdio: "inherit",
  env: { ...process.env, KNIP_DISABLE_RAW_TRANSFER: "1" },
});
process.exit(result.status ?? 1);

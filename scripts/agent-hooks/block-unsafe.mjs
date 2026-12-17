import { readFileSync } from "node:fs";

const SECRET_FILE = /(^|[\\/])(\.env(\..+)?|[^\\/]+\.(pem|key|p12|pfx))$/i;
const ALLOWED_ENV = /(^|[\\/])\.env\.example$/i;
const PROVIDER_GUIDE = /\.pdf$/i;
const UNSAFE_COMMAND = /(--no-verify|--no-gpg-sign|rm\s+-rf\s+[/~]|git\s+push\s+.*--force)/;

function block(message) {
  console.error(`BLOCKED: ${message}`);
  process.exit(2);
}

let input;
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}

const toolInput = input.tool_input ?? {};
const file = toolInput.file_path;
const command = toolInput.command;

if (typeof file === "string") {
  if (SECRET_FILE.test(file) && !ALLOWED_ENV.test(file)) {
    block("secret and key files must not be edited by an agent. Edit them by hand.");
  }
  if (PROVIDER_GUIDE.test(file)) {
    block("provider guides (PDF) must never be added to the repository.");
  }
}

if (typeof command === "string" && UNSAFE_COMMAND.test(command)) {
  block("this command skips safety checks or is destructive. Fix the cause instead.");
}

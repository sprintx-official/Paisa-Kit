import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const FORBIDDEN_FILE = /(^|\/)(\.env(\..+)?|[^/]+\.(pem|key|p12|pfx|pdf))$/i;
const ALLOWED_FILE = /(^|\/)\.env\.example$/i;

const PATTERNS = [
  ["private key", /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{30,}\b/],
  ["GitHub fine-grained token", /\bgithub_pat_[A-Za-z0-9_]{40,}\b/],
  ["npm token", /\bnpm_[A-Za-z0-9]{30,}\b/],
  ["Slack token", /\bxox[abprs]-[A-Za-z0-9-]{10,}\b/],
  ["Stripe live key", /\b[sr]k_live_[A-Za-z0-9]{16,}\b/],
  ["Anthropic or OpenAI key", /\bsk-(?:ant-)?[A-Za-z0-9_-]{32,}\b/],
];

const git = (args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

function scanAll() {
  const files = git(["ls-files", "-z"]).split("\0").filter(Boolean);
  return files.map((file) => {
    let text;
    try {
      text = readFileSync(file, "utf8");
    } catch {
      text = "";
    }
    return {
      file,
      lines: text.split("\n").map((content, index) => ({ content, number: index + 1 })),
    };
  });
}

function scanStaged() {
  const diff = git(["diff", "--cached", "-U0", "--no-color", "--diff-filter=ACM"]);
  const entries = [];
  let current;
  let number = 0;
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++ b/")) {
      current = { file: line.slice(6), lines: [] };
      entries.push(current);
    } else if (line.startsWith("@@")) {
      number = Number(/\+(\d+)/.exec(line)?.[1] ?? 0) - 1;
    } else if (current && line.startsWith("+") && !line.startsWith("+++")) {
      number += 1;
      current.lines.push({ content: line.slice(1), number });
    }
  }
  return entries;
}

function stagedNames() {
  return git(["diff", "--cached", "--name-only", "--diff-filter=ACM", "-z"])
    .split("\0")
    .filter(Boolean);
}

const all = process.argv.includes("--all");
const problems = [];

const names = all ? git(["ls-files", "-z"]).split("\0").filter(Boolean) : stagedNames();
for (const file of names) {
  if (FORBIDDEN_FILE.test(file) && !ALLOWED_FILE.test(file)) {
    problems.push(`${file}: this kind of file must never be committed`);
  }
}

for (const { file, lines } of all ? scanAll() : scanStaged()) {
  for (const { content, number } of lines) {
    for (const [name, pattern] of PATTERNS) {
      if (pattern.test(content)) problems.push(`${file}:${number}: looks like a ${name}`);
    }
  }
}

if (problems.length) {
  console.error("\nPossible secrets or forbidden files found:\n");
  for (const problem of problems) console.error(`  ${problem}`);
  console.error("\nRemove them, rotate any real secret, and use fictional values in tests.\n");
  process.exit(1);
}

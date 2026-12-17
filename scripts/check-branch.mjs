#!/usr/bin/env node
// Checks that a branch name follows the rules: `feature/<name>` or `fix/<name>`,
// lowercase letters, digits, dots, dashes and slashes. Direct work on main is not allowed.
// Usage: node scripts/check-branch.mjs [branch-name]   (defaults to the current branch)

import { execFileSync } from "node:child_process";

const PATTERN = /^(feature|fix)\/[a-z0-9][a-z0-9._/-]*[a-z0-9]$/;
const PROTECTED = new Set(["main", "master"]);

// `symbolic-ref` also works on a new repository that has no commits yet.
function currentBranch() {
  try {
    return execFileSync("git", ["symbolic-ref", "--short", "HEAD"], {
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    // Detached HEAD happens during rebases and cherry-picks. Nothing to check there.
    return undefined;
  }
}

const branch = process.argv[2] ?? currentBranch();
if (branch === undefined) process.exit(0);

if (PROTECTED.has(branch)) {
  console.error(`\nDirect commits to "${branch}" are not allowed.`);
  console.error("Create a branch first, for example: git checkout -b feature/short-name\n");
  process.exit(1);
}

if (!PATTERN.test(branch) || branch.includes("//")) {
  console.error(`\nBranch name "${branch}" is not allowed.`);
  console.error("Use feature/<name> or fix/<name> (lowercase letters, digits, . _ - /).");
  console.error("Rename it with: git branch -m feature/short-name\n");
  process.exit(1);
}

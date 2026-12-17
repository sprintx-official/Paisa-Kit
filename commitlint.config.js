// Commit message rules. Format: `type: short message` or `type(scope): short message`.
// Everything lowercase, short, and no references to AI tools or agents.

export const TYPES = [
  "feature",
  "fix",
  "docs",
  "style",
  "refactor",
  "test",
  "chore",
  "ci",
  "build",
  "perf",
];

const AI_REFERENCE =
  /\b(claude|anthropic|openai|chatgpt|gpt|copilot|gemini|codex|cursor|llm|ai|generated (with|by))\b/i;

export default {
  plugins: [
    {
      rules: {
        "no-ai-references": (parsed) => {
          const text = [parsed.header, parsed.body, parsed.footer].filter(Boolean).join("\n");
          return [!AI_REFERENCE.test(text), "commit message must not reference AI tools or agents"];
        },
      },
    },
  ],
  rules: {
    "type-enum": [2, "always", TYPES],
    "type-case": [2, "always", "lower-case"],
    "type-empty": [2, "never"],
    "scope-case": [2, "always", "lower-case"],
    "subject-empty": [2, "never"],
    "subject-case": [2, "always", "lower-case"],
    "subject-full-stop": [2, "never", "."],
    "header-max-length": [2, "always", 60],
    "body-max-line-length": [2, "always", 100],
    "no-ai-references": [2, "always"],
  },
};

"use client";

import { Check, Copy, Terminal } from "lucide-react";
import { useState } from "react";

export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <button
      type="button"
      aria-label="Copy command"
      onClick={() => {
        void navigator.clipboard.writeText(command).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="flex w-full max-w-md items-center gap-3 rounded-lg border bg-fd-card px-4 py-3 text-left font-mono text-xs text-fd-muted-foreground transition-colors hover:text-fd-foreground"
    >
      <Terminal className="size-4 shrink-0" />
      <span className="flex-1 truncate">{command}</span>
      {copied ? <Check className="size-4 shrink-0" /> : <Copy className="size-4 shrink-0" />}
    </button>
  );
}

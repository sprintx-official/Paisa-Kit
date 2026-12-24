import { ArrowRight, Code } from "lucide-react";
import Link from "next/link";
import { CodeSamples } from "@/components/code-samples";
import { CopyCommand } from "@/components/copy-command";
import { repository } from "@/lib/layout.shared";

const button = "inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium";

export function Hero() {
  return (
    <section className="hero-grid grid gap-12 border-b px-6 py-16 lg:grid-cols-[1fr_1.15fr] lg:px-10 lg:py-24">
      <div className="flex min-w-0 flex-col items-start justify-center">
        <Link
          href="/docs/quickstart"
          className="flex items-center gap-2 rounded-full border bg-fd-background px-3 py-1 text-xs text-fd-muted-foreground hover:text-fd-foreground"
        >
          <span className="size-1.5 rounded-full bg-fd-primary" />
          UBL card payments are available
          <ArrowRight className="size-3" />
        </Link>
        <h1 className="mt-6 text-5xl font-semibold tracking-tighter text-balance xl:text-6xl">
          Pakistani payments for Node.js
        </h1>
        <p className="mt-5 max-w-md text-lg text-fd-muted-foreground">
          An open-source TypeScript SDK for wallet and bank payments. Write the integration once,
          and every provider behaves the same way.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/docs"
            className={`${button} bg-fd-primary text-fd-primary-foreground hover:opacity-85`}
          >
            Get started
            <ArrowRight className="size-4" />
          </Link>
          <a href={repository} className={`${button} border bg-fd-background hover:bg-fd-accent`}>
            <Code className="size-4" />
            View source
          </a>
        </div>
        <div className="mt-8 w-full">
          <CopyCommand command={`git clone ${repository}.git`} />
        </div>
      </div>
      <div className="min-w-0 self-center">
        <CodeSamples name="home" minHeight="min-h-[31rem]" />
      </div>
    </section>
  );
}

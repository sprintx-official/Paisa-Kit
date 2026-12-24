import { ArrowRight, Boxes } from "lucide-react";
import Link from "next/link";
import { FrameworkLogo } from "@/components/framework-logo";
import { features, frameworks, providers, steps } from "@/lib/home-content";

const title = "text-2xl font-semibold tracking-tight sm:text-3xl";

function Heading({ heading, text }: { heading: string; text: string }) {
  return (
    <div className="border-b px-6 py-12 lg:px-10">
      <h2 className={title}>{heading}</h2>
      <p className="mt-2 text-fd-muted-foreground">{text}</p>
    </div>
  );
}

export function Frameworks() {
  return (
    <ul className="grid grid-cols-2 gap-px border-b bg-fd-border lg:grid-cols-4">
      {frameworks.map((item) => (
        <li key={item.name} className="flex items-center gap-4 bg-fd-background px-6 py-6 lg:px-10">
          {item.icon ? (
            <FrameworkLogo name={item.icon} className="size-7 shrink-0" />
          ) : (
            <Boxes className="size-7 shrink-0" />
          )}
          <div>
            <p className="text-lg font-semibold tracking-tight">{item.name}</p>
            <p className="text-sm text-fd-muted-foreground">{item.detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Flow() {
  return (
    <section>
      <Heading
        heading="How a payment works"
        text="The same four steps with every provider and framework."
      />
      <ol className="grid gap-px border-b bg-fd-border sm:grid-cols-2 lg:grid-cols-4">
        {steps.map(({ icon: Icon, title: name, text }, index) => (
          <li key={name} className="bg-fd-background px-6 py-8 lg:px-8">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-lg border bg-fd-card">
                <Icon className="size-5 text-fd-primary" />
              </span>
              <span className="font-mono text-xs text-fd-muted-foreground">{index + 1} of 4</span>
            </div>
            <h3 className="mt-5 font-medium">{name}</h3>
            <p className="mt-2 text-sm text-fd-muted-foreground">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Features() {
  return (
    <section>
      <Heading
        heading="Rules the SDK keeps for you"
        text="Payment code fails in expensive ways. These are built in."
      />
      <ul className="grid gap-px border-b bg-fd-border sm:grid-cols-2 lg:grid-cols-3">
        {features.map(({ icon: Icon, title: name, text }) => (
          <li
            key={name}
            className="bg-fd-background px-6 py-8 transition-colors hover:bg-fd-card lg:px-8"
          >
            <Icon className="size-5 text-fd-primary" />
            <h3 className="mt-4 font-medium">{name}</h3>
            <p className="mt-2 text-sm text-fd-muted-foreground">{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Providers() {
  return (
    <section>
      <Heading heading="Providers" text="One interface. New providers arrive as new packages." />
      <ul className="divide-y border-b">
        {providers.map((provider) => (
          <li
            key={provider.name}
            className="grid grid-cols-[1fr_auto] items-center gap-4 px-6 py-5 sm:grid-cols-[12rem_1fr_auto] lg:px-10"
          >
            <p className="text-lg font-semibold tracking-tight">{provider.name}</p>
            <p className="order-last col-span-2 text-sm text-fd-muted-foreground sm:order-none sm:col-span-1">
              {provider.detail}
            </p>
            <span
              className={`rounded-full px-3 py-1 text-xs ${
                provider.status === "Available"
                  ? "bg-fd-primary text-fd-primary-foreground"
                  : "border text-fd-muted-foreground"
              }`}
            >
              {provider.status}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Closing() {
  return (
    <section className="hero-grid flex flex-col items-center px-6 py-20 text-center">
      <h2 className={title}>Try it without a bank account</h2>
      <p className="mt-3 max-w-md text-fd-muted-foreground">
        The fake provider runs on your machine, so you can build the whole flow first.
      </p>
      <Link
        href="/docs/quickstart"
        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-fd-primary px-5 py-2.5 text-sm font-medium text-fd-primary-foreground hover:opacity-85"
      >
        Read the quickstart
        <ArrowRight className="size-4" />
      </Link>
    </section>
  );
}

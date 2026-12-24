"use client";

import type { ReactNode } from "react";
import { FrameworkLogo, type Logo } from "./framework-logo";
import { ModuleSelect } from "./module-select";
import { useStoredChoice } from "./use-stored-choice";

interface Variant {
  label: string;
  file: string;
  block: ReactNode;
}

interface Tab {
  label: string;
  icon?: Logo;
  variants: Variant[];
}

const chip = "flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-[13px] font-medium";
const active = "border-fd-primary text-fd-foreground";
const idle = "border-transparent text-fd-muted-foreground hover:text-fd-foreground";

export function CodeWindow({ tabs, minHeight }: { tabs: Tab[]; minHeight?: string }) {
  const [storedTab, setTab] = useStoredChoice("paisakit-framework");
  const [storedModule, setModule] = useStoredChoice("paisakit-module");
  const tab = tabs.find((item) => item.label === storedTab) ?? tabs[0];
  const variant = tab?.variants.find((item) => item.label === storedModule) ?? tab?.variants[0];
  if (!tab || !variant) return null;

  return (
    <div className="not-prose my-6 overflow-hidden rounded-xl border bg-fd-background text-left first:mt-0">
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-b px-2">
        <div className="flex max-w-full overflow-x-auto" role="tablist">
          {tabs.map((item) => (
            <button
              key={item.label}
              type="button"
              role="tab"
              aria-selected={item === tab}
              onClick={() => setTab(item.label)}
              className={`${chip} ${item === tab ? active : idle}`}
            >
              {item.icon ? <FrameworkLogo name={item.icon} className="size-[18px]" /> : null}
              {item.label}
            </button>
          ))}
        </div>
        {tab.variants.length > 1 ? (
          <div className="ml-auto py-2">
            <ModuleSelect
              options={tab.variants.map((item) => item.label)}
              value={variant.label}
              onChange={setModule}
            />
          </div>
        ) : null}
      </div>
      <div className="border-b bg-fd-card px-4 py-2 font-mono text-xs text-fd-muted-foreground">
        {variant.file}
      </div>
      <div className={`code-window overflow-x-auto ${minHeight ?? ""}`}>
        <div key={variant.file}>{variant.block}</div>
      </div>
    </div>
  );
}

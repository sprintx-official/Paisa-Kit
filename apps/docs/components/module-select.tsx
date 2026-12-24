"use client";

import { buttonVariants } from "fumadocs-ui/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "fumadocs-ui/components/ui/popover";
import { Check, ChevronDown, Package, PackageOpen } from "lucide-react";
import { useState } from "react";

const details: Record<string, { icon: typeof Package; hint: string }> = {
  ESM: { icon: PackageOpen, hint: "import" },
  CommonJS: { icon: Package, hint: "require" },
};

interface Props {
  options: string[];
  value: string;
  onChange: (value: string) => void;
}

export function ModuleSelect({ options, value, onChange }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label="Module format"
        className={`${buttonVariants({ variant: "secondary", size: "sm" })} shrink-0 gap-2 data-[popup-open]:bg-fd-accent`}
      >
        {value}
        <ChevronDown className="size-3.5 text-fd-muted-foreground" />
      </PopoverTrigger>
      <PopoverContent align="end" className="flex flex-col">
        {options.map((option) => {
          const detail = details[option];
          const Icon = detail?.icon ?? Package;
          return (
            <button
              key={option}
              type="button"
              onClick={() => {
                onChange(option);
                setOpen(false);
              }}
              className="inline-flex items-center gap-2 rounded-lg p-2 text-sm hover:bg-fd-accent hover:text-fd-accent-foreground"
            >
              <Icon className="size-4" />
              {option}
              <span className="font-mono text-xs text-fd-muted-foreground">{detail?.hint}</span>
              {option === value ? <Check className="ms-auto size-3.5" /> : null}
            </button>
          );
        })}
      </PopoverContent>
    </Popover>
  );
}

"use client";

import { Popover, PopoverContent, PopoverTrigger } from "fumadocs-ui/components/ui/popover";
import { ArrowUpRight, Menu } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { repository } from "@/lib/repository";

const item = "flex items-center gap-2 rounded-lg px-3 py-2.5 text-lg hover:bg-fd-accent";

export function SiteMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label="Site menu" className="rounded-md p-2 hover:bg-fd-accent">
        <Menu className="size-5" />
      </PopoverTrigger>
      <PopoverContent
        align="end"
        className="flex w-[calc(100vw-1rem)] max-w-sm flex-col gap-1 bg-fd-popover"
      >
        <Link href="/" onClick={close} className={item}>
          Home
        </Link>
        <Link href="/docs" onClick={close} className={item}>
          Docs
        </Link>
        <a href={repository} onClick={close} className={item}>
          GitHub
          <ArrowUpRight className="size-4 text-fd-muted-foreground" />
        </a>
        <div className="mt-1 flex items-center justify-between border-t px-3 pt-3 pb-1">
          <span className="text-sm text-fd-muted-foreground">Theme</span>
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
}

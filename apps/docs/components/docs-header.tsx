"use client";

import { useNotebookLayout } from "fumadocs-ui/layouts/notebook";
import { PanelLeft } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { repository } from "@/lib/repository";
import { GithubIcon } from "./github-icon";
import { Logo } from "./logo";
import { SiteMenu } from "./site-menu";

export function DocsHeader(props: ComponentProps<"header">) {
  const { slots } = useNotebookLayout();
  const Theme = slots.themeSwitch;
  const Search = slots.searchTrigger;
  const Sidebar = slots.sidebar;

  return (
    <header
      id="nd-subnav"
      {...props}
      className="sticky top-(--fd-docs-row-1) z-10 flex flex-col bg-fd-background/80 backdrop-blur-sm [grid-area:header] layout:[--fd-header-height:--spacing(14)] max-md:layout:[--fd-header-height:--spacing(25)]"
    >
      <div data-header-body="" className="flex h-14 items-center gap-2 border-b px-4">
        <div className="flex flex-1 items-center">
          <Link href="/">
            <Logo />
          </Link>
        </div>
        {Search ? (
          <Search.full className="w-full max-w-sm rounded-xl ps-2.5 max-md:hidden" />
        ) : null}
        <div className="flex flex-1 items-center justify-end gap-1">
          <nav className="flex items-center gap-4 pe-2 max-lg:hidden">
            <Link href="/docs" className="text-sm font-medium">
              Docs
            </Link>
            <a
              href={repository}
              aria-label="GitHub"
              className="text-fd-muted-foreground hover:text-fd-foreground"
            >
              <GithubIcon className="size-4.5" />
            </a>
          </nav>
          <div className="flex items-center gap-2 max-lg:hidden">
            {Theme ? <Theme /> : null}
            {Sidebar ? (
              <Sidebar.collapseTrigger className="rounded-full border p-1.5 text-fd-muted-foreground hover:bg-fd-accent">
                <PanelLeft className="size-4.5" />
              </Sidebar.collapseTrigger>
            ) : null}
          </div>
          <div className="flex items-center lg:hidden">
            {Search ? <Search.sm className="p-2 md:hidden" /> : null}
            <SiteMenu>{Theme ? <Theme /> : null}</SiteMenu>
          </div>
        </div>
      </div>
      {Sidebar ? (
        <div className="flex h-11 items-center border-b px-2 md:hidden">
          <Sidebar.trigger className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm font-medium hover:bg-fd-accent">
            <PanelLeft className="size-4" />
            Browse docs
          </Sidebar.trigger>
        </div>
      ) : null}
    </header>
  );
}

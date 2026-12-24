import { DocsLayout } from "fumadocs-ui/layouts/notebook";
import type { ReactNode } from "react";
import { DocsHeader } from "@/components/docs-header";
import { Logo } from "@/components/logo";
import { source } from "@/lib/source";

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <DocsLayout
      tree={source.getPageTree()}
      nav={{ title: <Logo />, mode: "top" }}
      slots={{ header: DocsHeader }}
      sidebar={{ banner: <p className="font-semibold md:hidden">Browse docs</p> }}
    >
      {children}
    </DocsLayout>
  );
}

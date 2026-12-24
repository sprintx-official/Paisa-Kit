import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { Logo } from "@/components/logo";
import { repository } from "./repository";

export { repository };

export function baseOptions(): BaseLayoutProps {
  return {
    nav: { title: <Logo /> },
    githubUrl: repository,
    links: [{ text: "Docs", url: "/docs", active: "nested-url" }],
  };
}

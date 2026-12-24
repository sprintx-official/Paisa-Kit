import { notFound } from "next/navigation";
import { markdownPath, pageMarkdown, source } from "@/lib/source";

export const revalidate = false;

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const requested = `/md/${(await params).slug.join("/")}`;
  const page = source.getPages().find((item) => markdownPath(item.slugs) === requested);
  if (!page) notFound();
  return new Response(await pageMarkdown(page), {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
}

export function generateStaticParams() {
  return source.getPages().map((page) => ({ slug: markdownPath(page.slugs).split("/").slice(2) }));
}

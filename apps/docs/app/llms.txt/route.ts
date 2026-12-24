import { markdownPath, source } from "@/lib/source";

export const revalidate = false;

export function GET() {
  const links = source
    .getPages()
    .map(
      (page) =>
        `- [${page.data.title}](${markdownPath(page.slugs)}): ${page.data.description ?? ""}`,
    );
  return new Response(`# PaisaKit\n\n${links.join("\n")}\n`);
}

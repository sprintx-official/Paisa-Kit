import { loader } from "fumadocs-core/source";
import { defineDocs } from "fumadocs-mdx/macro";
import { sampleSets } from "./samples";

const docs = defineDocs({
  dir: "content/docs",
  docs: {
    postprocess: { includeProcessedMarkdown: true },
  },
});

export const source = loader(docs.toFumadocsSource(), { baseUrl: "/docs" });

export const markdownPath = (slugs: string[]) =>
  `/md/${slugs.length ? slugs.join("/") : "index"}.md`;

const fences = (name: string) =>
  (sampleSets[name] ?? [])
    .flatMap((tab) =>
      tab.variants.map(
        (item) =>
          `**${tab.label}, ${item.label}** (${item.file})\n\n\`\`\`${item.lang}\n${item.code}\n\`\`\``,
      ),
    )
    .join("\n\n");

const plain = (markdown: string) =>
  markdown
    .replace(/<CodeSample name="([^"]+)"\s*\/>/g, (_match, name: string) => fences(name))
    .replace(/<Callout[^>]*title="([^"]+)"[^>]*>/g, "**$1**")
    .replace(/^\s*<\/Callout>\s*$/gm, "")
    .replace(/<Step>\s*([\s\S]*?)\s*<\/Step>/g, "- $1")
    .replace(/^\s*<\/?Steps>\s*$/gm, "")
    .replace(/ \[#[\w-]+\]$/gm, "")
    .replace(/\n{3,}/g, "\n\n");

export async function pageMarkdown(page: (typeof source)["$inferPage"]): Promise<string> {
  return `# ${page.data.title}\n\n${plain(await page.data.getText("processed"))}`;
}

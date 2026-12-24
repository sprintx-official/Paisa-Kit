import { ServerCodeBlock } from "fumadocs-ui/components/codeblock.rsc";
import { sampleSets } from "@/lib/samples";
import { CodeWindow } from "./code-window";

const lineHighlighter = (lines: number[]) => ({
  name: "highlight-lines",
  line(node: { properties: Record<string, unknown> }, line: number) {
    if (lines.includes(line)) {
      node.properties["class"] = `${String(node.properties["class"] ?? "")} highlighted`;
    }
  },
});

export function CodeSamples({ name, minHeight }: { name: string; minHeight?: string }) {
  const tabs = (sampleSets[name] ?? []).map(({ label, icon, variants }) => ({
    label,
    icon,
    variants: variants.map((variant) => ({
      label: variant.label,
      file: variant.file,
      block: (
        <ServerCodeBlock
          lang={variant.lang}
          code={variant.code}
          transformers={[lineHighlighter(variant.highlight)]}
          codeblock={{ "data-line-numbers": true, viewportProps: { className: "max-h-none" } }}
        />
      ),
    })),
  }));

  return <CodeWindow tabs={tabs} minHeight={minHeight} />;
}

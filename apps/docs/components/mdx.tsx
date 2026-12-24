import { Step, Steps } from "fumadocs-ui/components/steps";
import defaultComponents from "fumadocs-ui/mdx";
import type { MDXComponents } from "mdx/types";
import { CodeSamples } from "./code-samples";

export function getMDXComponents(): MDXComponents {
  return { ...defaultComponents, Step, Steps, CodeSample: CodeSamples };
}

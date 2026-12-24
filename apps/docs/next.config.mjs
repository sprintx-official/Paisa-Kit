import { createMDX } from "fumadocs-mdx/next";

const config = {
  output: "export",
  reactStrictMode: true,
  images: { unoptimized: true },
};

export default createMDX()(config);

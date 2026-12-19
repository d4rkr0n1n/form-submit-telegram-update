import type { NextConfig } from "next";

// Set by .github/workflows/nextjs.yml. GitHub Pages only serves static files,
// from a sub-path, so that build needs different settings.
const forPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  // Static exports don't support these two yet.
  cacheComponents: !forPages,
  partialPrefetching: !forPages,
  ...(forPages && {
    output: "export",
    basePath: process.env.PAGES_BASE_PATH,
  }),
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

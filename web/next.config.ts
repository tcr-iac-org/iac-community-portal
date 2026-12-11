import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained Node server in .next/standalone, so the app can run on
  // any Node host (cPanel Node.js app, VPS, container) — no Vercel-only features.
  output: "standalone",
  // Data files are read at runtime by path, which build tracing can't see;
  // list them so the standalone bundle includes them.
  outputFileTracingIncludes: {
    "/**": ["./data/**/*"],
    "/styleguide": ["./src/styles/tokens.css"],
  },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;

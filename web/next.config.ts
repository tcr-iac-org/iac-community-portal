import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained Node server in .next/standalone, so the app can run on
  // any Node host (cPanel Node.js app, VPS, container) — no Vercel-only features.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;

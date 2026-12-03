import type { NextConfig } from "next";

// GitHub Pages serves the site under /<repo>; the deploy workflow sets this.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Phase 1 is fully static (demo data), so it can be exported for GitHub Pages.
  // Remove `output: "export"` in Phase 2 when auth/server features arrive (deploy on Vercel).
  output: "export",
  trailingSlash: true,
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
};

export default nextConfig;

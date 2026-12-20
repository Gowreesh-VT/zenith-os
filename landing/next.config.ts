import type { NextConfig } from "next";

// Static export: `npm run build` writes a plain HTML/CSS/JS site to `out/`,
// which any static host (your own server, Cloudflare Pages, GitHub Pages, Netlify…) can serve.
const nextConfig: NextConfig = {
  output: "export",
  images: { unoptimized: true },
  // Cache Components and Partial Prefetching are not supported with static export.
  cacheComponents: false,
  partialPrefetching: false,
};

export default nextConfig;

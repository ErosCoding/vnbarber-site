import type { NextConfig } from "next";

// PREVIEW_EXPORT=1 gera uma versão estática com caminhos relativos, só para prévia.
const preview = process.env.PREVIEW_EXPORT === "1";

const nextConfig: NextConfig = {
  ...(preview ? { cacheComponents: false, partialPrefetching: false } : { cacheComponents: true, partialPrefetching: true }),
  ...(preview ? { output: "export", assetPrefix: ".", images: { unoptimized: true }, distDir: ".next-preview" } : {}),
  serverExternalPackages: ["@electric-sql/pglite", "postgres"],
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

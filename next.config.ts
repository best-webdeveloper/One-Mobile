import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* No `output: "standalone"` — Vercel handles its own serverless output,
     and the sandbox only ever runs `next dev`. */

  /* File tracing:
     • /api/export-source — zips the project SOURCE at runtime, so the
       lambda needs the source files present (works on Vercel too:
       download your source from the live site at any time).
     • /uploads/** — fallback so the catch-all file route can also serve
       the images that ship inside public/uploads/ (belt-and-braces; the
       static CDN serves them first). */
  outputFileTracingIncludes: {
    "/api/export-source": [
      "./src/**/*",
      "./prisma/**/*",
      "./public/**/*",
      "./scripts/**/*",
      "./examples/**/*",
      "./package.json",
      "./bun.lock",
      "./tsconfig.json",
      "./next.config.ts",
      "./tailwind.config.ts",
      "./postcss.config.mjs",
      "./components.json",
      "./eslint.config.mjs",
      "./vercel.json",
      "./.env.example",
      "./.gitignore",
      "./DEPLOYMENT.md",
      "./README.md",
    ],
    "/uploads/**": ["./public/uploads/**"],
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;

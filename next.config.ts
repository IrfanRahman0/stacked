import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // PGlite loads its own database files, so it must not be bundled.
  serverExternalPackages: ["@electric-sql/pglite"],
  cacheComponents: true,
  partialPrefetching: true,
  // Vercel gives each release extra addresses, where logging in is refused.
  redirects: async () => {
    const main = process.env.BETTER_AUTH_URL;
    if (process.env.VERCEL_ENV !== "production" || !main) return [];
    return [
      {
        source: "/:path*",
        missing: [{ type: "host", value: new URL(main).hostname }],
        destination: `${new URL(main).origin}/:path*`,
        permanent: false,
      },
    ];
  },
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        // No other site may show Stacked inside its own page.
        { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "same-origin" },
      ],
    },
  ],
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

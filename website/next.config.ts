import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // REQUIRED — without this, Next.js redirects /api/contact/ → /api/contact
  // (308 for POST, which browsers follow but Django can't match without the
  //  trailing slash). The redirect happens BEFORE the rewrite runs, so the
  //  trailing-slash-preserving destination below would never be reached.
  skipTrailingSlashRedirect: true,

  async rewrites() {
    // Read on the server only — not exposed to the browser bundle.
    // Next.js runs inside your Codespace, so 127.0.0.1:8000 reaches Django
    // directly (no public-port forwarding, no auth on the port).
    const BACKEND =
      process.env.BACKEND_URL || "http://127.0.0.1:8000";

    return [
      {
        source: "/api/:path*",
        // Trailing slash on the destination is what Django needs — for both
        // POST /api/contact/ and POST /api/public/queries/ (and any other
        // endpoint you add later).
        destination: `${BACKEND}/api/:path*/`,
      },
    ];
  },

  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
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
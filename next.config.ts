import type { NextConfig } from "next";

const config: NextConfig = {
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  serverExternalPackages: ["@react-pdf/renderer"],
  outputFileTracingIncludes: { "/api/pdf/**": ["./lib/pdf/fonts/*"], "/c/**": ["./lib/pdf/fonts/*"] },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
      { source: "/c/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};
export default config;

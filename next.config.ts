import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

const config: NextConfig = {
  output: process.env.DOCKER_BUILD ? "standalone" : undefined,
  serverExternalPackages: ["@react-pdf/renderer"],
  outputFileTracingIncludes: { "/api/pdf/**": ["./lib/pdf/fonts/*"], "/c/**": ["./lib/pdf/fonts/*"] },
  poweredByHeader: false,
  async headers() {
    const csp = [
      "default-src 'self'",
      `img-src 'self' data: blob: ${supabase}`,
      `media-src 'self' ${supabase}`,
      `connect-src 'self' ${supabase}${process.env.NODE_ENV === "development" ? " ws:" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      `script-src 'self' 'unsafe-inline'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
      "font-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
      { source: "/c/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};
export default config;

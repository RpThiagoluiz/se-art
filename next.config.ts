import type { NextConfig } from "next";

// Headers that do not change per request. The Content-Security-Policy needs a nonce
// per request, so it is set in src/middleware.ts instead.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Legacy equivalent of CSP `frame-ancestors 'none'`, for older browsers.
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  // Self-contained server (.next/standalone) with only the files it needs, so the
  // Docker image ships no dev dependencies and runs without `npm install`.
  output: "standalone",

  // Do not advertise the framework in every response.
  poweredByHeader: false,

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },

  async redirects() {
    return [{ source: "/", destination: "/tasks", permanent: false }];
  },
};

export default nextConfig;

import { NextResponse, type NextRequest } from "next/server";
import { buildContentSecurityPolicy } from "@/server/security/content-security-policy";

// CSP and security headers: docs/adr/0014-security-headers-and-csp.md
// A fresh nonce per request. Next.js reads the CSP from the request headers and adds
// the nonce to its own scripts. `x-nonce` exposes it to Server Components
// (`(await headers()).get("x-nonce")`) in case a script ever needs it explicitly.
export function middleware(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = buildContentSecurityPolicy({
    nonce,
    isDev: process.env.NODE_ENV === "development",
  });

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Static files are served as-is; prefetches reuse the page's policy.
      source: "/((?!_next/static|_next/image|favicon.ico).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};

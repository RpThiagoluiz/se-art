# ADR-0014: Security headers and a nonce-based CSP

- **Status**: Accepted
- **Date**: 2026-12-03

## Context

React escapes rendered values, but a Content-Security-Policy is the second line of defense if anything ever injects markup. Next.js adds inline scripts for hydration, so a strict policy needs either `'unsafe-inline'` (which defeats the purpose) or a nonce. A nonce must be different on every response, so it cannot be baked into pages rendered at build time.

## Options considered

| Option                             | Pros                                                                                 | Cons                                                          |
| ---------------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| No CSP, only basic headers         | pages can be static                                                                  | no protection against injected scripts                        |
| CSP with `'unsafe-inline'` scripts | pages can be static                                                                  | blocks little; injected inline scripts still run              |
| Hash-based CSP                     | static-friendly                                                                      | Next.js inline scripts change per build and per page; brittle |
| Nonce-based CSP from middleware    | strict: only scripts with this response's nonce run; the documented Next.js approach | every page must render per request                            |

## Decision

**Per-request CSP** in `src/middleware.ts`, built by `src/server/security/content-security-policy.ts`:

```
default-src 'self';
script-src 'self' 'nonce-<random>' 'strict-dynamic';   (+ 'unsafe-eval' in development only)
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;  font-src 'self';  connect-src 'self';
object-src 'none';  base-uri 'self';  form-action 'self';  frame-ancestors 'none'
```

- The nonce goes to Next.js through the request's CSP header, so Next adds it to its own scripts. It is also forwarded as `x-nonce`, for a Server Component that ever needs to tag a script explicitly.
- The root layout sets `dynamic = "force-dynamic"`. A page prerendered at build time would carry no nonce and its scripts would be blocked. The task list must render per request anyway, because its data lives in memory.
- `style-src` allows `'unsafe-inline'`: inline `style` attributes (React `style={...}`, libraries) cannot carry a nonce. Style injection is far less dangerous than script injection.

**Static headers** for every route in `next.config.ts`: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` (camera, microphone, geolocation, topics off), `Cross-Origin-Opener-Policy: same-origin`, and `poweredByHeader: false`.

**Not included**: HSTS and `upgrade-insecure-requests`. The app is served over plain HTTP locally and in the container. Both belong to the TLS-terminating proxy in a real deployment.

## Consequences

- No page is static. That costs nothing here, since the main page is dynamic by nature.
- Adding a third-party script, font or API origin requires a CSP change; it fails visibly in the browser console otherwise.
- Verified in a headless browser in production and development: every `<script>` on the page carries the response's nonce and there are no CSP violations. A same-origin script served without the nonce was blocked by the browser.

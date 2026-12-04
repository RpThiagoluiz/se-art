interface CspOptions {
  nonce: string;
  isDev: boolean;
}

// Policy and trade-offs: docs/adr/0014-security-headers-and-csp.md
/**
 * Nonce-based Content-Security-Policy. Only scripts carrying this request's nonce run
 * ('strict-dynamic' also trusts scripts they load), so an injected <script> does not.
 * Pure function: used by the middleware (Edge runtime) and unit tested on its own.
 */
export function buildContentSecurityPolicy({
  nonce,
  isDev,
}: CspOptions): string {
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Next.js dev (React Refresh) evaluates code at run time; production does not.
    "script-src": [
      "'self'",
      `'nonce-${nonce}'`,
      "'strict-dynamic'",
      ...(isDev ? ["'unsafe-eval'"] : []),
    ],
    // Inline `style` attributes (React `style={...}`, libraries) cannot carry a nonce.
    // Style injection is far less dangerous than script injection: accepted trade-off.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'none'"],
  };

  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

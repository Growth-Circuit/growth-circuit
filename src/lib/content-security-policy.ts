export function contentSecurityPolicy(requestUrl: URL) {
  return [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    `frame-src 'self'${requestUrl.pathname === "/" ? " https://luma.com" : ""}`,
    "form-action 'self'",
    "object-src 'none'",
    "script-src 'self' 'unsafe-inline' https://static.cloudflareinsights.com",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    `connect-src 'self' ${requestUrl.origin} https://*.supabase.co https://cloudflareinsights.com`,
  ].join("; ");
}

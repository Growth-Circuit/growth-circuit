const INGESTION_URL = "https://artemis.api.tryprofound.com/v1/logs/cloudflare_worker";
const EXCLUDED_PATHS = [
  "/admin", "/api", "/apply", "/auth", "/cart", "/checkout", "/community",
  "/homepage-preview", "/media/community", "/myspace", "/newsletter/confirm",
  "/people/admin", "/people/claim", "/people/edit", "/rss.xml",
  "/sitemap-community.xml", "/submit",
];
const CAMPAIGN_QUERY_PARAMS = [
  "utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "utm_id",
];

const STATIC_ASSET_PREFIXES = [
  "/_astro/", "/fonts/", "/community/members/", "/community/logos/", "/hosts/", "/tool-icons/", "/og/",
];
const STATIC_ASSET_EXTENSION = /\.(?:png|jpe?g|webp|avif|gif|svg|ico|css|m?js|map|woff2?|ttf|otf)$/i;

export function isStaticAssetPath(pathname: string): boolean {
  try {
    const path = decodeURIComponent(pathname).toLowerCase().replace(/\/{2,}/g, "/");
    return STATIC_ASSET_PREFIXES.some((prefix) => path.startsWith(prefix)) || STATIC_ASSET_EXTENSION.test(path);
  } catch {
    return false;
  }
}

export function isPrivateAnalyticsPath(pathname: string): boolean {
  try {
    const path = decodeURIComponent(pathname).toLowerCase().replace(/\/{2,}/g, "/");
    return EXCLUDED_PATHS.some((excluded) => path === excluded || path.startsWith(excluded + "/"));
  } catch {
    return true;
  }
}

function referrerOrigin(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.origin : null;
  } catch {
    return null;
  }
}

export async function sendProfoundAnalytics(
  request: Request,
  url: URL,
  response: Response,
  token: string,
): Promise<void> {
  const queryParams: Record<string, string> = {};
  for (const key of CAMPAIGN_QUERY_PARAMS) {
    const value = url.searchParams.get(key);
    if (value !== null) queryParams[key] = value;
  }

  let bytes = 0;
  for (const [key, value] of response.headers) {
    bytes += key.length + value.length + 4;
  }
  const contentLength = Number(response.headers.get("content-length"));
  if (
    request.method !== "HEAD" && response.status !== 204 && response.status !== 304
    && Number.isSafeInteger(contentLength) && contentLength > 0
  ) {
    bytes += contentLength;
  }

  const ingestion = await fetch(INGESTION_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-Key": token },
    redirect: "manual",
    signal: AbortSignal.timeout(5_000),
    body: JSON.stringify([{
      timestamp: Date.now(),
      host: url.hostname,
      method: request.method,
      pathname: url.pathname,
      query_params: queryParams,
      ip: request.headers.get("cf-connecting-ip"),
      userAgent: request.headers.get("user-agent"),
      referer: referrerOrigin(request.headers.get("referer")),
      bytes,
      status: response.status,
    }]),
  });

  if (!ingestion.ok) {
    console.warn(JSON.stringify({ event: "profound_analytics_ingestion_rejected", status: ingestion.status }));
  }
  await ingestion.body?.cancel();
}

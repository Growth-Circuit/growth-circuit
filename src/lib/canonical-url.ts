import { isStaticAssetPath } from "@/lib/profound-agent-analytics";

const TRAILING_SLASH_SKIP_EXACT = new Set(["/people/claim", "/people/edit", "/people/admin"]);
const TRAILING_SLASH_SKIP_PREFIXES = [
  "/api",
  "/_astro",
  "/auth",
  "/community",
  "/admin/community",
  "/media/community",
  "/homepage-preview",
  "/newsletter/confirm",
];
const STATIC_FILE_EXTENSION =
  /\.(?:png|jpe?g|webp|avif|gif|svg|ico|css|m?js|map|woff2?|ttf|otf|txt|xml|json|webmanifest|pdf|ics)$/i;

function pathStartsWith(pathname: string, roots: string[]) {
  return roots.some((root) => pathname === root || pathname.startsWith(`${root}/`));
}

export function getCanonicalNoTrailingSlashUrl(url: URL, method: string): URL | null {
  const upperMethod = method.toUpperCase();
  if (upperMethod !== "GET" && upperMethod !== "HEAD") return null;

  const { pathname } = url;
  if (pathname === "/" || !pathname.endsWith("/")) return null;

  const stripped = pathname.replace(/\/+$/, "");
  if (!stripped || stripped.startsWith("//")) return null;

  if (TRAILING_SLASH_SKIP_EXACT.has(stripped)) return null;
  if (pathStartsWith(stripped, TRAILING_SLASH_SKIP_PREFIXES)) return null;
  if (isStaticAssetPath(pathname) || isStaticAssetPath(stripped) || STATIC_FILE_EXTENSION.test(stripped)) {
    return null;
  }

  const destination = new URL(url.toString());
  destination.pathname = stripped;
  return destination;
}

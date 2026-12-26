export const LINKEDIN_MISSING = "Add your LinkedIn profile URL.";
const LINKEDIN_ORG = "Use your personal LinkedIn profile URL, not a company or school page.";
const LINKEDIN_INVALID = "Use a personal LinkedIn profile URL, like https://www.linkedin.com/in/your-name.";
function looseUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 200 || /[\s<>]/.test(trimmed)) return null;
  const withScheme = trimmed.startsWith("//")
    ? `https:${trimmed}`
    : /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    return new URL(withScheme);
  } catch {
    return null;
  }
}
function isLinkedInHost(hostname: string) {
  const host = hostname.toLowerCase().replace(/\.$/, "");
  return host === "linkedin.com" || host === "www.linkedin.com" || /^[a-z]{2}\.linkedin\.com$/.test(host);
}
type LinkedInCheck = { ok: true; url: string } | { ok: false; reason: "missing" | "org" | "invalid" };
export function inspectLinkedInProfile(value: unknown): LinkedInCheck {
  if (typeof value !== "string" || value.trim() === "") return { ok: false, reason: "missing" };
  const url = looseUrl(value);
  if (!url || url.username || url.password || (url.protocol !== "http:" && url.protocol !== "https:")) {
    return { ok: false, reason: "invalid" };
  }
  let pathname = url.pathname;
  try { pathname = decodeURIComponent(pathname); } catch { return { ok: false, reason: "invalid" }; }
  const segments = pathname.replace(/\/+$/, "").split("/").slice(1);
  const linkedInHost = isLinkedInHost(url.hostname);
  const head = segments[0]?.toLowerCase();
  if (linkedInHost && (head === "company" || head === "school")) return { ok: false, reason: "org" };
  if (!linkedInHost || segments.length !== 2 || head !== "in") return { ok: false, reason: "invalid" };
  const slug = segments[1];
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,98}[A-Za-z0-9])?$/.test(slug)) return { ok: false, reason: "invalid" };
  return { ok: true, url: `https://www.linkedin.com/in/${slug}` };
}
export function normalizeLinkedInProfile(value: unknown) {
  const result = inspectLinkedInProfile(value);
  return result.ok ? result.url : null;
}
export function linkedInSignupError(value: unknown) {
  const result = inspectLinkedInProfile(value);
  if (result.ok) return null;
  if (result.reason === "missing") return LINKEDIN_MISSING;
  if (result.reason === "org") return LINKEDIN_ORG;
  return LINKEDIN_INVALID;
}

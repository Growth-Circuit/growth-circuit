/**
 * Local company mark icons for the Growth Circuit job board (`/jobs`).
 *
 * Every icon is stored locally under `public/` (never hotlinked at runtime).
 * Companies not yet in this map render a clean monogram badge fallback on `/jobs`.
 */
const COMPANY_LOGOS: Record<string, string> = {
  "bamboo ai": "/community/logos/job-bamboo-ai.png",
  basata: "/community/logos/job-basata.png",
  "best practice institute": "/community/logos/job-best-practice-institute.png",
  clickhouse: "/community/logos/job-clickhouse.png",
  dualentry: "/community/logos/job-dualentry.png",
  "gc ai": "/community/logos/job-gc-ai.png",
  gong: "/community/logos/job-gong.png",
  lovable: "/community/logos/job-lovable.png",
  pingaura: "/community/logos/job-pingaura.png",
  profound: "/community/logos/job-profound.png",
  "ruder finn": "/community/logos/job-ruder-finn.png",
  "spring health": "/community/logos/job-spring-health.png",
  stuut: "/community/logos/job-stuut.png",
  // Additional local brand marks already in the repo for archived/future roles
  block: "/community/logos/block.svg",
  carta: "/community/logos/carta.svg",
  clay: "/community/logos/clay.avif",
  figma: "/community/logos/figma.svg",
  notion: "/tool-icons/notion.svg",
  openai: "/tool-icons/openai.png",
  perplexity: "/tool-icons/perplexity.svg",
  toast: "/community/logos/toast.svg",
  vercel: "/community/logos/vercel.svg",
  webflow: "/tool-icons/webflow.svg",
};

function normalizeCompanyKey(company: string) {
  return company.trim().toLowerCase().replace(/\s+/g, " ");
}

export function jobCompanyLogo(company: string): string | null {
  return COMPANY_LOGOS[normalizeCompanyKey(company)] ?? null;
}

export function jobCompanyMonogram(company: string): string {
  const words = company
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}

export function registeredJobCompanyLogos(): Readonly<Record<string, string>> {
  return COMPANY_LOGOS;
}

import citations from "@/data/citations.json";

export type CitationRecord = {
  total: number;
  total_formatted: string;
  by_engine: Record<string, number>;
  top_engine: string;
  top_engines_formatted: string;
};

export type CitationsFile = {
  _meta: {
    synced_at: string | null;
    window_days: number;
    window_start: string | null;
    window_end: string | null;
    category_id: string;
    category: string;
    hostname: string;
    threshold: number;
    url_count: number;
    total_citations: number;
  };
  pages: Record<string, CitationRecord>;
};

const bundled = citations as CitationsFile;

/** Lowercase the path and drop a trailing slash so lookups match `questionPath(slug)`. */
export function normalizeCitationPath(path: string) {
  const trimmed = path.trim().toLowerCase();
  if (!trimmed) return "/";
  const withSlash = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return withSlash.replace(/\/+$/, "") || "/";
}

/** Citation counts for one page. Returns null when the path is missing or below the badge threshold. */
export function getPageCitations(path: string, data: CitationsFile = bundled): CitationRecord | null {
  const record = data.pages[normalizeCitationPath(path)];
  if (!record || record.total < 1) return null;
  return record;
}

export function citationWindowDays(data: CitationsFile = bundled) {
  return data._meta.window_days;
}

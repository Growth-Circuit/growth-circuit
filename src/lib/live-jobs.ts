import { z } from "astro/zod";

export const LIVE_JOBS_FEED_URL =
  "https://raw.githubusercontent.com/Growth-Circuit/jobs/main/data/jobs.json";
export const LIVE_JOBS_REPO_URL = "https://github.com/Growth-Circuit/jobs";

const FETCH_TIMEOUT_MS = 5000;

export const LIVE_JOB_CATEGORY_LABELS: Record<string, string> = {
  marketing_engineering: "Marketing Engineer",
  growth_engineering: "Growth Engineer",
  gtm_engineering: "GTM Engineer",
  content_engineering: "Content Engineer",
  aeo_seo: "AEO & SEO",
  growth_marketing: "Growth Marketing",
};

const salarySchema = z.object({
  min: z.number().nullable().optional(),
  max: z.number().nullable().optional(),
  currency: z.string().trim().min(1).default("USD"),
  period: z.string().trim().min(1).default("year"),
});

export const liveJobSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  company: z.string().trim().min(1),
  location: z.string().trim().nullable().optional(),
  remote: z.boolean().default(false),
  workplace: z.enum(["remote", "hybrid", "onsite"]).nullable().optional(),
  apply_url: z.url(),
  source: z.string().trim().min(1),
  source_url: z.url().nullable().optional(),
  posted_at: z.string().trim().nullable().optional(),
  first_seen: z.string().trim().min(1),
  last_seen: z.string().trim().min(1),
  category: z.string().trim().min(1),
  salary: salarySchema.nullable().optional(),
  employment_type: z.string().trim().nullable().optional(),
  curated: z.boolean().default(false),
  status: z.enum(["live", "listed_unverified"]).default("live"),
  is_nyc: z.boolean().default(false),
  cities: z.array(z.string().trim()).default([]),
  country: z.union([z.string().trim(), z.array(z.string().trim())]).nullable().optional(),
  places: z.array(z.object({ city: z.string().trim().nullable(), country: z.string().trim().nullable() })).optional(),
});

export const liveJobsDatasetSchema = z.object({
  schema_version: z.literal(1),
  generated_at: z.string().trim().min(1),
  run_date: z.string().trim().min(1),
  count: z.number().int().nonnegative(),
  categories: z.array(z.string().trim().min(1)).default([]),
  jobs: z.array(liveJobSchema),
});

export type LiveJob = z.infer<typeof liveJobSchema>;
export type LiveJobsDataset = z.infer<typeof liveJobsDatasetSchema>;

export function parseLiveJobsDataset(raw: unknown): LiveJobsDataset | null {
  const parsed = liveJobsDatasetSchema.safeParse(raw);
  if (!parsed.success) return null;
  return parsed.data;
}

export function liveJobCategoryLabel(category: string): string {
  if (LIVE_JOB_CATEGORY_LABELS[category]) return LIVE_JOB_CATEGORY_LABELS[category];
  return category
    .split("_")
    .filter(Boolean)
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(" ");
}

export function liveJobWorkplaceLabel(job: Pick<LiveJob, "workplace" | "remote">): string {
  if (job.workplace === "remote" || (!job.workplace && job.remote)) return "Remote";
  if (job.workplace === "hybrid") return "Hybrid";
  if (job.workplace === "onsite") return "On-site";
  return "";
}

function formatCompactMoney(amount: number, currency: string): string {
  const symbol = currency === "USD" ? "$" : currency === "GBP" ? "£" : currency === "EUR" ? "€" : `${currency} `;
  if (amount >= 1000) {
    const thousands = amount / 1000;
    const label = Number.isInteger(thousands) ? String(thousands) : thousands.toFixed(1).replace(/\.0$/, "");
    return `${symbol}${label}K`;
  }
  return `${symbol}${amount.toLocaleString("en-US")}`;
}

export function formatLiveJobSalary(salary: LiveJob["salary"]): string {
  if (!salary) return "Not listed";
  const min = typeof salary.min === "number" ? salary.min : null;
  const max = typeof salary.max === "number" ? salary.max : null;
  const currency = salary.currency || "USD";
  if (min !== null && max !== null && min !== max) {
    return `${formatCompactMoney(min, currency)} to ${formatCompactMoney(max, currency)}`;
  }
  const single = min ?? max;
  if (single !== null) return formatCompactMoney(single, currency);
  return "Not listed";
}

export function normalizeCountries(country: LiveJob["country"]): string[] {
  if (!country) return [];
  return Array.isArray(country) ? country.filter(Boolean) : [country];
}

export interface LiveJobsSummary {
  totalCount: number;
  nycCount: number;
  remoteCount: number;
  salaryCount: number;
  usdMin: number | null;
  usdMax: number | null;
  nycUsdMin: number | null;
  nycUsdMax: number | null;
}

export function summarizeLiveJobs(dataset: LiveJobsDataset): LiveJobsSummary {
  const jobs = dataset.jobs;
  const nycCount = jobs.filter((job) => job.is_nyc).length;
  const remoteCount = jobs.filter((job) => job.remote || job.workplace === "remote").length;

  const usdSalaries = jobs
    .filter((job) => job.salary && job.salary.currency === "USD" && (job.salary.min || job.salary.max))
    .map((job) => ({
      isNyc: job.is_nyc,
      min: job.salary?.min ?? job.salary?.max ?? null,
      max: job.salary?.max ?? job.salary?.min ?? null,
    }))
    .filter((entry): entry is { isNyc: boolean; min: number; max: number } => entry.min !== null && entry.max !== null);

  const nycUsd = usdSalaries.filter((entry) => entry.isNyc);

  return {
    totalCount: jobs.length,
    nycCount,
    remoteCount,
    salaryCount: jobs.filter((job) => Boolean(job.salary && (job.salary.min || job.salary.max))).length,
    usdMin: usdSalaries.length ? Math.min(...usdSalaries.map((entry) => entry.min)) : null,
    usdMax: usdSalaries.length ? Math.max(...usdSalaries.map((entry) => entry.max)) : null,
    nycUsdMin: nycUsd.length ? Math.min(...nycUsd.map((entry) => entry.min)) : null,
    nycUsdMax: nycUsd.length ? Math.max(...nycUsd.map((entry) => entry.max)) : null,
  };
}

function schemaEmploymentType(value: string | null | undefined): string {
  switch (value) {
    case "part_time":
      return "PART_TIME";
    case "contract":
      return "CONTRACTOR";
    case "internship":
      return "INTERN";
    default:
      return "FULL_TIME";
  }
}

/** Each city with its own country. Lists without `places` only name a country when the job has just one. */
function jobPlaces(job: LiveJob) {
  if (job.places) return job.places;
  const countries = normalizeCountries(job.country);
  const country = countries.length === 1 ? countries[0] : null;
  return job.cities.length ? job.cities.map((city) => ({ city, country })) : countries.map((only) => ({ city: null, country: only }));
}

export function liveJobsItemListJsonLd(dataset: LiveJobsDataset) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Growth Circuit Marketing & GTM Engineer Jobs",
    numberOfItems: dataset.jobs.length,
    itemListElement: dataset.jobs.map((job, index) => {
      const remote = job.remote || job.workplace === "remote";
      const places = jobPlaces(job);
      // A remote job's countries say where you can live, not where the office is.
      const jobLocation = places.filter((place) => place.city || !remote).map(({ city, country }) => ({
        "@type": "Place",
        address: {
          "@type": "PostalAddress",
          ...(city ? { addressLocality: city } : {}),
          ...(country ? { addressCountry: country } : {}),
        },
      }));
      const remoteCountries = remote ? [...new Set(places.filter((place) => !place.city).map((place) => place.country))] : [];

      const baseSalary =
        job.salary && (job.salary.min || job.salary.max)
          ? {
              "@type": "MonetaryAmount",
              currency: job.salary.currency || "USD",
              value: {
                "@type": "QuantitativeValue",
                ...(job.salary.min ? { minValue: job.salary.min } : {}),
                ...(job.salary.max ? { maxValue: job.salary.max } : {}),
                unitText: (job.salary.period || "year").toUpperCase(),
              },
            }
          : undefined;

      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "JobPosting",
          title: job.title,
          hiringOrganization: {
            "@type": "Organization",
            name: job.company,
          },
          datePosted: job.posted_at || job.first_seen,
          employmentType: schemaEmploymentType(job.employment_type),
          url: job.apply_url,
          ...(remote ? { jobLocationType: "TELECOMMUTE" } : {}),
          ...(jobLocation.length ? { jobLocation } : {}),
          ...(remoteCountries.length ? { applicantLocationRequirements: remoteCountries.map((name) => ({ "@type": "Country", name })) } : {}),
          ...(baseSalary ? { baseSalary } : {}),
        },
      };
    }),
  };
}

let cachedPromise: Promise<LiveJobsDataset | null> | undefined;

export async function fetchLiveJobsDataset(fetchImpl: typeof fetch = fetch, retryDelayMs = 2000): Promise<LiveJobsDataset | null> {
  if (fetchImpl === fetch && cachedPromise) return cachedPromise;

  // One failed request would publish the archived newsletter list instead, so try three times.
  const run = async (): Promise<LiveJobsDataset | null> => {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, retryDelayMs * (attempt - 1)));
      try {
        const response = await fetchImpl(LIVE_JOBS_FEED_URL, {
          signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
          headers: {
            Accept: "application/json",
            "User-Agent": "GrowthCircuit/1.0 (+https://growthcircuit.club)",
          },
        });
        if (response.ok) return parseLiveJobsDataset((await response.json()) as unknown);
        console.warn(`[jobs] list request failed with ${response.status} (try ${attempt} of 3)`);
      } catch (error) {
        console.warn(`[jobs] list request failed: ${error instanceof Error ? error.name : "unknown"} (try ${attempt} of 3)`);
      }
    }
    return null;
  };

  const promise = run();
  if (fetchImpl === fetch) cachedPromise = promise;
  return promise;
}

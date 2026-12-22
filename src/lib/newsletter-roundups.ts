export type EventLocationTag = "manhattan" | "brooklyn" | "nyc" | "online";
export type EventPricingTag = "free" | "paid" | "approval";
export type EventSection = "this-week" | "coming-up";

export interface ParsedNewsletterEvent {
  dateTime: string;
  title: string;
  url: string;
  details: string;
  locationTag: EventLocationTag;
  pricingTag: EventPricingTag;
  isWorkshopOrDemo: boolean;
  section: EventSection;
}

export interface NewsletterIssueSummary {
  eventCount: number;
  thisWeekCount: number;
  comingUpCount: number;
  highlights: string[];
}

export interface RecurringEventGroup {
  name: string;
  issueCount: number;
  eventCount: number;
  latestIssueSlug: string;
  latestPublishedAt: string;
  locationTag: EventLocationTag;
  sampleTitles: string[];
}

export interface ParsedJobListing {
  category: string;
  role: string;
  url: string;
  company: string;
  location: string;
  level: string;
  salary: string;
  rawMeta: string;
  isNyc: boolean;
  isRemote: boolean;
  minSalaryK: number | null;
  maxSalaryK: number | null;
  issueSlug: string;
  issuePublishedAt: string;
}

export interface NewsletterIssueLike {
  slug: string;
  publishedAt: string;
  body: string;
}

const ONLINE_PATTERN = /\b(online|zoom|virtual|webinar|online in slack)\b/i;
const BROOKLYN_PATTERN =
  /\b(brooklyn|park slope|williamsburg|dumbo|prospect park|grand army plaza|greenpoint|bushwick|cobble hill|carroll gardens|fort greene)\b/i;
const MANHATTAN_PATTERN =
  /\b(manhattan|chelsea|west village|east village|greenwich village|south village|soho|noho|nomad|midtown|union square|times square|financial district|fidi|hudson yards|hudson square|flatiron|gramercy|tribeca|chinatown|little italy|lower east side|upper east side|upper west side|garment district|kips bay|meatpacking|betaworks|pier 57|nyu stern|central park|columbus circle|penn district|world trade center|535 8th ave|the glasshouse|high line|founders house|superwall|squarespace hq|automattic|elevenlabs hq)\b/i;

const PAID_PATTERN = /\$\d+(?:\.\d+)?(?!\s*k?\s*prize)\b|\bpaid\b/i;
const APPROVAL_PATTERN =
  /\b(free\/approval|free\/apply|free\/waitlist|invite[- ]only|approval|waitlist|apply|register interest|rsvp)\b/i;

const WORKSHOP_OR_DEMO_PATTERN =
  /\b(workshop|demos?|show\s*&\s*tell|show and tell|hackathon|buildathon|office hours|hands-on|live build|live session|teardowns?|lightning talks|open mic|vibe coding|build night|training|masterclass|war room|ama)\b/i;

function stripMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function unwrapOuterParens(value: string): string {
  const trimmed = value.trim();
  if (!trimmed.startsWith("(")) return trimmed;
  let depth = 0;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      depth -= 1;
      if (depth === 0) {
        if (i === trimmed.length - 1) return trimmed.slice(1, -1).trim();
        break;
      }
    }
  }
  return trimmed.replace(/^\(/, "").replace(/\)$/, "").trim();
}

function classifyLocation(details: string, title: string): EventLocationTag {
  if (ONLINE_PATTERN.test(details)) return "online";
  if (BROOKLYN_PATTERN.test(details) || BROOKLYN_PATTERN.test(title)) return "brooklyn";
  if (MANHATTAN_PATTERN.test(details) || MANHATTAN_PATTERN.test(title)) return "manhattan";
  if (ONLINE_PATTERN.test(title)) return "online";
  return "nyc";
}

function classifyPricing(details: string): EventPricingTag {
  if (PAID_PATTERN.test(details)) return "paid";
  if (APPROVAL_PATTERN.test(details)) return "approval";
  return "free";
}

function parseEventBulletLine(line: string, section: EventSection): ParsedNewsletterEvent | null {
  const trimmed = line.trim();
  if (!trimmed.startsWith("- ") && !trimmed.startsWith("* ")) return null;
  const content = trimmed.slice(2).trim();

  // Find the first markdown link: [title](url)
  const linkMatch = /\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/.exec(content);
  if (!linkMatch || linkMatch.index === undefined) return null;

  const beforeLink = content.slice(0, linkMatch.index).trim();
  const dateTime = beforeLink.replace(/\s*[-–—]+\s*$/, "").trim();
  const title = stripMarkdown(linkMatch[1]);
  const url = linkMatch[2].trim();

  const afterLink = content.slice(linkMatch.index + linkMatch[0].length).trim();
  let details = "";
  const parenStart = afterLink.indexOf("(");
  if (parenStart !== -1) {
    details = stripMarkdown(unwrapOuterParens(afterLink.slice(parenStart)));
  } else if (afterLink) {
    details = stripMarkdown(afterLink);
  }

  if (!title || !url) return null;

  const combined = `${title} ${details}`;
  return {
    dateTime,
    title,
    url,
    details,
    locationTag: classifyLocation(details, title),
    pricingTag: classifyPricing(details),
    isWorkshopOrDemo: WORKSHOP_OR_DEMO_PATTERN.test(combined),
    section,
  };
}

function classifyEventHeading(headingText: string): EventSection | "growth-circuit" | null {
  const plain = stripMarkdown(headingText).toLowerCase();
  if (/^(?:cool\s+)?nyc events this week\b/.test(plain)) return "this-week";
  if (/^coming up\b/.test(plain)) return "coming-up";
  if (/^upcoming\s+growth circuit\s+events\b/.test(plain)) return "growth-circuit";
  return null;
}

/**
 * Parses markdown event bullets under `## NYC Events This Week` (or `## Cool NYC Events This Week`)
 * and `## Coming up` sections from a newsletter issue body.
 */
export function parseNewsletterEvents(body: string): ParsedNewsletterEvent[] {
  const events: ParsedNewsletterEvent[] = [];
  let currentSection: EventSection | null = null;

  for (const line of body.replace(/\r\n/g, "\n").split("\n")) {
    const headingMatch = /^##\s+(.+?)\s*$/.exec(line);
    if (headingMatch) {
      const classified = classifyEventHeading(headingMatch[1]);
      currentSection = classified === "this-week" || classified === "coming-up" ? classified : null;
      continue;
    }
    if (!currentSection) continue;
    const parsed = parseEventBulletLine(line, currentSection);
    if (parsed) events.push(parsed);
  }

  return events;
}

/**
 * Parses all event bullets in a newsletter issue, including `## Upcoming Growth Circuit Events`,
 * used for recurring community/series aggregation across the full archive.
 */
function parseAllIssueEventBullets(body: string): ParsedNewsletterEvent[] {
  const events: ParsedNewsletterEvent[] = [];
  let currentSection: EventSection | "growth-circuit" | null = null;

  for (const line of body.replace(/\r\n/g, "\n").split("\n")) {
    const headingMatch = /^##\s+(.+?)\s*$/.exec(line);
    if (headingMatch) {
      currentSection = classifyEventHeading(headingMatch[1]);
      continue;
    }
    if (!currentSection) continue;
    const section: EventSection = currentSection === "coming-up" ? "coming-up" : "this-week";
    const parsed = parseEventBulletLine(line, section);
    if (parsed) events.push(parsed);
  }

  return events;
}

export function summarizeNewsletterIssue(body: string, maxHighlights = 3): NewsletterIssueSummary {
  const events = parseNewsletterEvents(body);
  const thisWeek = events.filter((event) => event.section === "this-week");
  const comingUp = events.filter((event) => event.section === "coming-up");

  const highlights: string[] = [];
  const seen = new Set<string>();
  for (const event of [...thisWeek, ...comingUp]) {
    const key = event.title.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    highlights.push(event.title);
    if (highlights.length >= maxHighlights) break;
  }

  return {
    eventCount: events.length,
    thisWeekCount: thisWeek.length,
    comingUpCount: comingUp.length,
    highlights,
  };
}

interface SeriesMatcher {
  name: string;
  pattern: RegExp;
  urlPattern?: RegExp;
}

const SERIES_MATCHERS: SeriesMatcher[] = [
  { name: "Good Friends Run Club", pattern: /\bgood friends run club\b|\bpost-thanksgiving run club\b/i },
  { name: "Growth Circuit Show & Tell", pattern: /^(?:growth circuit\s+)?show\s*&\s*tell$/i },
  { name: "Profound", pattern: /\bprofound\b(?!\s*\(not me\))/i, urlPattern: /tryprofound\.com/i },
  { name: "Claude for Marketers", pattern: /\bclaude\s+(?:for marketers|for cmos|art\s*&\s*ai)\b/i },
  { name: "Deepline", pattern: /\bdeepline\b/i },
  { name: "Superpath", pattern: /\bsuperpath\b/i, urlPattern: /luma\.com\/superpath/i },
  { name: "Double Diamond", pattern: /\bdouble diamond\b/i },
  { name: "ElevenLabs / ElevenCreative", pattern: /\beleven(?:labs|creative)\b/i },
  { name: "Ramp", pattern: /\b(?:with|by|x|×)\s+ramp\b|\bramp\s*\+/i },
  { name: "Every", pattern: /\bevery irl\b|\bby every\b/i, urlPattern: /every\.to/i },
  { name: "App Growth LIVE", pattern: /\bapp growth live\b/i, urlPattern: /luma\.com\/agl-/i },
  { name: "Vibe Coding for Designers", pattern: /\bvibe coding for designers\b/i },
  { name: "AI Marketers Guild", pattern: /\bai marketers guild\b|\bfirst wednesday\b/i, urlPattern: /luma\.com\/firstwed/i },
  { name: "Workshop Wednesday (Founders House)", pattern: /\bworkshop wednesday\b/i },
  { name: "Superwall", pattern: /\bsuperwall\b/i, urlPattern: /luma\.com\/sw-/i },
  { name: "Digital Marketers NYC", pattern: /\bdigital marketers nyc\b/i },
  { name: "Higgsfield", pattern: /\bhiggsfield\b/i },
  { name: "Wispr Flow & Stanley", pattern: /\bwispr flow\b/i },
  { name: "Marketing Engineer Meetup NYC", pattern: /\bmarketing engineer meetup\b/i },
  { name: "Plug and Play", pattern: /\bplug and play\b/i },
];

function normalizeEventKey(event: ParsedNewsletterEvent): string {
  const cleanUrl = event.url.toLowerCase().replace(/\/+$/, "");
  // Some recurring series reuse the same short URL (e.g. luma.com/firstwed) for different monthly editions.
  if (cleanUrl.endsWith("/firstwed")) {
    return `${cleanUrl}::${event.title.toLowerCase()}`;
  }
  return cleanUrl;
}

function dominantLocation(counts: Record<EventLocationTag, number>): EventLocationTag {
  const order: EventLocationTag[] = ["manhattan", "brooklyn", "nyc", "online"];
  let best: EventLocationTag = "nyc";
  let bestCount = -1;
  for (const tag of order) {
    if (counts[tag] > bestCount) {
      best = tag;
      bestCount = counts[tag];
    }
  }
  return best;
}

/**
 * Deterministically aggregates recurring organizers and event series across published newsletter issues.
 * Only groups appearing in at least `minIssues` distinct issues (default 2) and at least `minDistinctEvents`
 * distinct events (default 2) are returned so single events promoted across multiple weeks are excluded.
 */
export function extractRecurringGroups(
  issues: NewsletterIssueLike[],
  options: { minIssues?: number; minDistinctEvents?: number } = {},
): RecurringEventGroup[] {
  const minIssues = options.minIssues ?? 2;
  const minDistinctEvents = options.minDistinctEvents ?? 2;

  const sorted = [...issues].sort(
    (left, right) => Date.parse(right.publishedAt) - Date.parse(left.publishedAt) || right.slug.localeCompare(left.slug),
  );

  const buckets = new Map<
    string,
    {
      name: string;
      issueSlugs: Set<string>;
      eventKeys: Set<string>;
      latestIssueSlug: string;
      latestPublishedAt: string;
      locations: Record<EventLocationTag, number>;
      sampleTitles: string[];
    }
  >();

  for (const issue of sorted) {
    const events = parseAllIssueEventBullets(issue.body);
    for (const event of events) {
      const haystack = `${event.title} ${event.details}`;
      for (const matcher of SERIES_MATCHERS) {
        const matched =
          matcher.pattern.test(haystack) || (matcher.urlPattern ? matcher.urlPattern.test(event.url) : false);
        if (!matched) continue;

        let bucket = buckets.get(matcher.name);
        if (!bucket) {
          bucket = {
            name: matcher.name,
            issueSlugs: new Set(),
            eventKeys: new Set(),
            latestIssueSlug: issue.slug,
            latestPublishedAt: issue.publishedAt,
            locations: { manhattan: 0, brooklyn: 0, nyc: 0, online: 0 },
            sampleTitles: [],
          };
          buckets.set(matcher.name, bucket);
        }

        bucket.issueSlugs.add(issue.slug);
        const eventKey = normalizeEventKey(event);
        if (!bucket.eventKeys.has(eventKey)) {
          bucket.eventKeys.add(eventKey);
          bucket.locations[event.locationTag] += 1;
          if (bucket.sampleTitles.length < 3 && !bucket.sampleTitles.includes(event.title)) {
            bucket.sampleTitles.push(event.title);
          }
        }
      }
    }
  }

  return Array.from(buckets.values())
    .filter((bucket) => bucket.issueSlugs.size >= minIssues && bucket.eventKeys.size >= minDistinctEvents)
    .map((bucket) => ({
      name: bucket.name,
      issueCount: bucket.issueSlugs.size,
      eventCount: bucket.eventKeys.size,
      latestIssueSlug: bucket.latestIssueSlug,
      latestPublishedAt: bucket.latestPublishedAt,
      locationTag: dominantLocation(bucket.locations),
      sampleTitles: bucket.sampleTitles,
    }))
    .sort(
      (left, right) =>
        right.issueCount - left.issueCount ||
        right.eventCount - left.eventCount ||
        left.name.localeCompare(right.name),
    );
}

function splitTopLevelCommas(value: string): string[] {
  const parts: string[] = [];
  let current = "";
  let depth = 0;

  for (const ch of value) {
    if (ch === "(") depth += 1;
    else if (ch === ")" && depth > 0) depth -= 1;

    if (ch === "," && depth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function extractSalaryBoundsK(salary: string): { minSalaryK: number | null; maxSalaryK: number | null } {
  const matches = Array.from(salary.matchAll(/\$(\d+(?:\.\d+)?)\s*k\b/gi)).map((m) => Number(m[1]));
  if (!matches.length) return { minSalaryK: null, maxSalaryK: null };
  return {
    minSalaryK: Math.min(...matches),
    maxSalaryK: Math.max(...matches),
  };
}

function cleanJobCategoryHeading(raw: string): string {
  return raw
    .replace(/^\*\*|\*\*$/g, "")
    .replace(/^#+\s*/, "")
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .trim();
}

/**
 * Parses curated job listings from a Growth Circuit jobs issue markdown file.
 * Supports both `## Category` headings and standalone bold headings like `**🔥 Marketing Engineer**`.
 */
export function parseJobsIssueListings(issue: NewsletterIssueLike): ParsedJobListing[] {
  const listings: ParsedJobListing[] = [];
  let currentCategory = "";

  for (const rawLine of issue.body.replace(/\r\n/g, "\n").split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    const h2Match = /^##\s+(.+?)\s*$/.exec(line);
    if (h2Match) {
      currentCategory = cleanJobCategoryHeading(h2Match[1]);
      continue;
    }

    const boldHeadingMatch = /^\*\*([^*]+)\*\*$/.exec(line);
    if (boldHeadingMatch) {
      currentCategory = cleanJobCategoryHeading(boldHeadingMatch[1]);
      continue;
    }

    if (!currentCategory) continue;
    if (!line.startsWith("- ") && !line.startsWith("* ")) continue;

    const bullet = line.slice(2).trim();
    const match = /^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)\s*@\s*([^.]+)\.\s*(.+)$/.exec(bullet);
    if (!match) continue;

    const role = stripMarkdown(match[1]);
    const url = match[2].trim();
    const company = stripMarkdown(match[3]);
    const rawMeta = stripMarkdown(match[4]);
    const parts = splitTopLevelCommas(rawMeta);

    const location = parts[0] ?? "";
    const level = parts.length >= 3 ? parts[1] : "";
    const salaryRaw = parts.length >= 3 ? parts.slice(2).join(", ") : (parts[1] ?? "");
    const salary = /salary not listed/i.test(salaryRaw) || !salaryRaw ? "Not listed" : salaryRaw;
    const { minSalaryK, maxSalaryK } = extractSalaryBoundsK(salary);

    listings.push({
      category: currentCategory,
      role,
      url,
      company,
      location,
      level,
      salary,
      rawMeta,
      isNyc: /\b(new york|nyc)\b/i.test(location),
      isRemote: /\bremote\b/i.test(location),
      minSalaryK,
      maxSalaryK,
      issueSlug: issue.slug,
      issuePublishedAt: issue.publishedAt,
    });
  }

  return listings;
}

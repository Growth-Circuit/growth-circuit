import type { Grade } from "./grade";
import { z } from "astro/zod";

/** Public questions feed, prerendered at `/q/index.json`. */
export type FeedEntry = {
  kind: "member" | "news";
  date: string;
  author: string | null;
  text: string;
  source_url: string;
};
export type FeedQuestion = {
  slug: string;
  title: string;
  topic: string;
  url: string;
  short_answer: string;
  answer_updated_at: string;
  entries: FeedEntry[];
  known_urls: string[];
  /** Profound prompts tracking this question page. */
  tracked_prompts?: string[];
  /** What Grok Bot should look for. */
  looking_for?: string;
  /** What counts as this topic, for the grader. */
  topic_means?: string;
  /** Set when the page has a section for things people built. */
  collects_builds?: boolean;
  /** The starting value. Admins can switch it in the inbox. Left out of the public feed. */
  auto_publish?: boolean;
};

export const PING_TYPES = ["question.created", "reply.created", "research.requested", "test"] as const;
export type PingType = (typeof PING_TYPES)[number];

export type Ping = {
  version: 1;
  event_id: string;
  event: PingType;
  sent_at: string;
  actor: "member" | "admin";
  question?: Pick<FeedQuestion, "slug" | "title" | "url" | "short_answer" | "answer_updated_at">;
  post?: { id: string; text: string };
  request?: string;
  known_urls?: string[];
  /** Counts up when we send a request again. */
  try?: number;
  /** What Grok Bot asked about this request, and what Nick or Lucy said. */
  answers?: RequestAnswer[];
};

export type RequestAnswer = { question: string; answer: string | null };

/**
 * `open` can be picked up. `claimed` has someone on it. `blocked` waits for an answer from us.
 * `stalled` means nobody picked it up or finished it after several tries.
 */
export type RequestState = "open" | "claimed" | "blocked" | "stalled" | "failed" | "done" | "closed";

/** Work we asked for, as the connector and the inbox see it. */
export type ResearchRequest = {
  event_id: string;
  event: PingType;
  state: RequestState;
  question_slug: string | null;
  request: string | null;
  post: string | null;
  worker: string | null;
  claimed_until: string | null;
  try: number;
  answers: RequestAnswer[];
  notes: string | null;
  asked_at: string;
};

export const claimSchema = z.object({
  event_id: z.string().trim().min(1).max(80),
  worker: z.string().trim().regex(/^[\w .-]{1,40}$/, "Use letters, numbers, spaces, dots and dashes.").describe("Your name, such as grok-bot. Each agent needs its own."),
  renew: z.boolean().default(false).describe("True when you already hold this request and need more time."),
});
export const blockSchema = z.object({
  event_id: z.string().trim().min(1).max(80),
  worker: claimSchema.shape.worker,
  question: z.string().trim().min(1).max(1000).describe("What you need from Nick or Lucy, as one clear question."),
});

const short = (max: number) => z.string().trim().min(1).max(max);

export const sourceSchema = z.object({
  url: short(2000).describe("The original source. Must start with https://"),
  title: short(300),
  author: short(200).nullable().describe("Who wrote or posted it. Null if unknown."),
  published_at: z.string().nullable().describe("YYYY-MM-DD, or null if the source does not say. Never guess."),
  effect: z.enum(["supports", "challenges", "changes", "answers", "builds"]).describe("Use builds for something a person or team made, only when the question has collects_builds."),
  summary: short(800).describe("One or two plain sentences on what the source says."),
  why: short(500).describe("One sentence on what it means for this question."),
  quote: short(600).nullable().describe("Copied word for word, 40 words at most. Null if no line stands out."),
  source_type: z.enum(["first_hand", "independent_test", "vendor", "news", "opinion"]),
  confidence: z.enum(["high", "medium", "low"]),
});
export type SourceInput = z.infer<typeof sourceSchema>;

export const submissionSchema = z.object({
  event_id: short(80).nullable().describe("The event_id we sent you, or null for something you found yourself."),
  question_slug: short(120).nullable().describe("An existing question, or null when you fill in suggested_question."),
  status: z.enum(["found", "nothing_found", "failed"]),
  sources: z.array(sourceSchema).max(5).default([]),
  suggested_answer_change: short(1000).nullable().default(null),
  suggested_question: short(300).nullable().default(null),
  notes: short(2000).nullable().default(null),
});
export type Submission = z.infer<typeof submissionSchema>;

export type SourceResult = { url: string; status: "published" | "needs_review" | "duplicate" | "rejected"; reason?: string };

const TRACKING_PARAM = /^(?:utm_|fbclid$|gclid$|ref$|ref_src$|ref_url$)/i;

/** The same page compares equal however it was linked. Returns null unless it is a normal https:// link. */
export function urlKey(value: string): string | null {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port || !url.hostname.includes(".")) return null;
  const host = url.hostname.replace(/^(?:www|m|mobile)\./, "").replace(/^twitter\.com$/, "x.com");
  const post = host === "x.com" ? url.pathname.match(/\/status\/(\d+)/) : null;
  if (post) return `x.com/status/${post[1]}`;
  for (const name of [...url.searchParams.keys()]) if (TRACKING_PARAM.test(name)) url.searchParams.delete(name);
  url.searchParams.sort();
  const query = url.searchParams.toString();
  return `${host}${url.pathname.replace(/\/+$/, "")}${query ? `?${query}` : ""}`;
}

function isRealDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

/** Why one source can't go to review, or null when it can. */
export function sourceProblem(source: SourceInput, now: number): string | null {
  if (!urlKey(source.url)) return "Use a public https:// link.";
  if (source.published_at !== null) {
    if (!isRealDate(source.published_at)) return "published_at must be a real YYYY-MM-DD date, or null.";
    if (Date.parse(`${source.published_at}T00:00:00Z`) > now + 86_400_000) return "published_at is in the future.";
  }
  if (source.quote && source.quote.split(/\s+/).length > 40) return "Keep the quote to 40 words.";
  return null;
}

export type SourceRow = SourceInput & {
  id: string;
  question_slug: string | null;
  suggested_question: string | null;
  suggested_answer_change: string | null;
  notes: string | null;
  /** `auto` is live but unreviewed. `kept` is live and reviewed. */
  state: "pending" | "auto" | "kept" | "dropped" | "done";
  /** Why it waited for review on a question that publishes on its own. */
  held: string | null;
  /** Jev's grade, when it answered. */
  grade: Grade | null;
  reason: string | null;
  created_at: number;
  reviewed_at: number | null;
};

export type Activity = {
  id: string;
  kind: PingType | "check";
  question_slug: string | null;
  text: string | null;
  state: "pending" | "sent" | "failed" | "checked";
  error: string | null;
  result: Submission["status"] | null;
  /** Null for tests, daily checks and anything sent before we tracked work. */
  work: RequestState | null;
  worker: string | null;
  notes: string | null;
  suggested_answer_change: string | null;
  at: number;
};

/** Why a source has to wait for a person even when its question publishes on its own. */
export function autoPublishProblem(source: SourceInput): string | null {
  if (source.effect === "challenges" || source.effect === "changes") return "It could change the answer.";
  if (source.source_type !== "first_hand" && source.source_type !== "independent_test") return "It isn't a first-hand report or an independent test.";
  if (source.confidence !== "high") return "Grok Bot wasn't fully confident.";
  if (!source.published_at) return "It has no date.";
  if (!source.quote || source.quote.trim().split(/\s+/).length < 4) return "It has no quote to check.";
  return null;
}

/** A source shown on its question page. */
export type LiveSource = Pick<SourceRow, "id" | "url" | "title" | "author" | "published_at" | "effect" | "summary" | "why"> & {
  question_slug: string;
  reviewed: boolean;
  /** YYYY-MM-DD */
  added: string;
};

/** The person in our CRM with the LinkedIn profile someone sent. */
export type ReplyPerson = { id: string; name: string | null; role: string | null };

/** What a visitor sent through the form on a question page, or on `/q` when they asked something new. */
export type ReplyRow = {
  id: string;
  /** Null when it's a new question. */
  question_slug: string | null;
  name: string;
  linkedin: string;
  text: string;
  /** `live` is on the page, or kept when it's a new question. `done` clears a kept question off the list. */
  state: "pending" | "live" | "dropped" | "done";
  /** Null when they aren't in the CRM, or we couldn't check. */
  person: ReplyPerson | null;
  created_at: number;
  reviewed_at: number | null;
};

/** A reply shown on its question page. */
export type LiveReply = Pick<ReplyRow, "id" | "name" | "linkedin" | "text"> & {
  question_slug: string;
  /** YYYY-MM-DD, when they wrote it. */
  date: string;
  /** YYYY-MM-DD, when it went live. */
  added: string;
};

export type LiveContent = { sources: LiveSource[]; replies: LiveReply[] };

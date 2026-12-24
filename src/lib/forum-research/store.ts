import { DurableObject } from "cloudflare:workers";
import type { SourceCheck } from "./review";
import {
  autoPublishProblem,
  sourceProblem,
  urlKey,
  type Activity,
  type FeedQuestion,
  type LiveSource,
  type Ping,
  type SourceResult,
  type SourceRow,
  type Submission,
} from "./contract";

export type ForumResearchEnv = {
  /** Grok Bot's routine webhook, from its "POST to" field. */
  FORUM_RESEARCH_WEBHOOK_URL?: string;
  FORUM_RESEARCH_WEBHOOK_KEY?: string;
};

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const RETRY_DELAYS = [60_000, 5 * 60_000, 30 * 60_000, 2 * HOUR, 6 * HOUR];
const MAX_SOURCES_PER_DAY = 100;
const MAX_IDEAS_PER_DAY = 2;
const MAX_AUTO_PER_DAY = 5;

type Row = Record<string, SqlStorageValue>;

/** Check active questions daily and quiet ones less. Slightly under a full day so a daily run never skips one. */
export function checkInterval(quietFor: number) {
  if (quietFor <= 14 * DAY) return 20 * HOUR;
  if (quietFor <= 60 * DAY) return 3 * DAY - 4 * HOUR;
  return 7 * DAY - 4 * HOUR;
}

export function webhookUrl(env: ForumResearchEnv) {
  try {
    const url = new URL(env.FORUM_RESEARCH_WEBHOOK_URL?.trim() || "");
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

const entryId = (entry: FeedQuestion["entries"][number]) =>
  [entry.author, entry.date, entry.source_url, entry.text.slice(0, 80)].join("|");

/** One instance holds the review inbox and the queue of pings to Grok Bot. */
export class ForumResearch extends DurableObject<ForumResearchEnv> {
  private readonly sql: SqlStorage;

  constructor(state: DurableObjectState, env: ForumResearchEnv) {
    super(state, env);
    this.sql = state.storage.sql;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS questions (
        slug TEXT PRIMARY KEY, seen TEXT NOT NULL, last_activity_at INTEGER NOT NULL, last_checked_at INTEGER
      );
      CREATE TABLE IF NOT EXISTS pings (
        id TEXT PRIMARY KEY, type TEXT NOT NULL, slug TEXT, payload TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'pending', attempts INTEGER NOT NULL DEFAULT 0,
        next_at INTEGER NOT NULL, error TEXT, created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS submissions (
        id TEXT PRIMARY KEY, event_id TEXT, slug TEXT, status TEXT NOT NULL,
        suggested_answer_change TEXT, suggested_question TEXT, notes TEXT, created_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS sources (
        id TEXT PRIMARY KEY, submission_id TEXT NOT NULL, slug TEXT NOT NULL, url_key TEXT NOT NULL,
        data TEXT NOT NULL, state TEXT NOT NULL DEFAULT 'pending', reason TEXT, reviewed_by TEXT,
        reviewed_at INTEGER, created_at INTEGER NOT NULL, UNIQUE (slug, url_key)
      );
      CREATE TABLE IF NOT EXISTS settings (slug TEXT PRIMARY KEY, looking_for TEXT, auto_publish INTEGER);
    `);
  }

  private rows(query: string, ...values: SqlStorageValue[]): Row[] {
    return this.sql.exec<Row>(query, ...values).toArray();
  }

  /** Pings Grok Bot about new questions and new member replies. News never pings, so its own finds can't start a loop. */
  async sync(questions: FeedQuestion[]) {
    const now = Date.now();
    let created = 0;
    for (const question of questions) {
      const members = question.entries.filter((entry) => entry.kind === "member");
      const ids = members.map(entryId);
      const [known] = this.rows("SELECT seen FROM questions WHERE slug = ?", question.slug);
      const newFocus = this.saveFocus(question);
      if (!known) {
        this.sql.exec("INSERT INTO questions (slug, seen, last_activity_at) VALUES (?, ?, ?)", question.slug, JSON.stringify(ids), now);
        this.addPing("question.created", now, { question, request: question.looking_for });
        created += 1;
        continue;
      }
      if (newFocus) {
        this.addPing("research.requested", now, { question, request: newFocus });
        created += 1;
      }
      const seen = new Set(JSON.parse(String(known.seen)) as string[]);
      const fresh = members.filter((entry) => !seen.has(entryId(entry)));
      if (!fresh.length) continue;
      this.sql.exec(
        "UPDATE questions SET seen = ?, last_activity_at = ? WHERE slug = ?",
        JSON.stringify([...new Set([...seen, ...ids])]), now, question.slug,
      );
      this.addPing("reply.created", now, { question, text: fresh.map((entry) => entry.text).join("\n\n") });
      created += 1;
    }
    await this.wake();
    return created;
  }

  /** Returns what to look for when it changed since the last run. */
  private saveFocus(question: FeedQuestion) {
    const focus = question.looking_for ?? null;
    const [saved] = this.rows("SELECT looking_for FROM settings WHERE slug = ?", question.slug);
    if ((saved?.looking_for ?? null) === focus) return null;
    this.sql.exec(
      "INSERT INTO settings (slug, looking_for) VALUES (?, ?) ON CONFLICT (slug) DO UPDATE SET looking_for = excluded.looking_for",
      question.slug, focus,
    );
    return focus;
  }

  /** Whether good sources go live on their own. The inbox switch wins over the question's file. */
  async autoPublish(slug: string, startsOn: boolean) {
    const [saved] = this.rows("SELECT auto_publish FROM settings WHERE slug = ?", slug);
    return typeof saved?.auto_publish === "number" ? saved.auto_publish === 1 : startsOn;
  }

  async setAutoPublish(slug: string, on: boolean) {
    this.sql.exec(
      "INSERT INTO settings (slug, auto_publish) VALUES (?, ?) ON CONFLICT (slug) DO UPDATE SET auto_publish = excluded.auto_publish",
      slug, on ? 1 : 0,
    );
  }

  async requestResearch(question: FeedQuestion, request: string) {
    const id = this.addPing("research.requested", Date.now(), { question, request });
    await this.wake();
    return id;
  }

  async sendTest() {
    const id = this.addPing("test", Date.now(), {});
    await this.wake();
    return id;
  }

  async retryPing(id: string) {
    this.sql.exec("UPDATE pings SET state = 'pending', attempts = 0, next_at = ?, error = NULL WHERE id = ? AND state = 'failed'", Date.now(), id);
    await this.wake();
  }

  private addPing(type: Ping["event"], now: number, extra: { question?: FeedQuestion; text?: string; request?: string }) {
    const id = `evt_${crypto.randomUUID()}`;
    const { question, text, request } = extra;
    const payload: Omit<Ping, "sent_at"> = {
      version: 1,
      event_id: id,
      event: type,
      actor: type === "reply.created" ? "member" : "admin",
      ...(question && {
        question: {
          slug: question.slug,
          title: question.title,
          url: question.url,
          short_answer: question.short_answer,
          answer_updated_at: question.answer_updated_at,
        },
        known_urls: question.known_urls,
      }),
      ...(text && { post: { id: `post_${id.slice(4)}`, text } }),
      ...(request && { request }),
    };
    this.sql.exec(
      "INSERT INTO pings (id, type, slug, payload, next_at, created_at) VALUES (?, ?, ?, ?, ?, ?)",
      id, type, question?.slug ?? null, JSON.stringify(payload), now, now,
    );
    return id;
  }

  private configured() {
    return Boolean(webhookUrl(this.env) && this.env.FORUM_RESEARCH_WEBHOOK_KEY?.trim());
  }

  /** Pings wait here until the webhook is set up. The hourly sync wakes them once it is. */
  private async wake() {
    if (!this.configured()) return;
    const [next] = this.rows("SELECT MIN(next_at) AS at FROM pings WHERE state = 'pending'");
    if (typeof next?.at === "number") await this.ctx.storage.setAlarm(Math.max(next.at, Date.now()));
  }

  async alarm() {
    if (!this.configured()) return;
    const due = this.rows("SELECT * FROM pings WHERE state = 'pending' AND next_at <= ? ORDER BY created_at LIMIT 10", Date.now());
    for (const ping of due) {
      const error = await this.deliver(String(ping.payload));
      const attempts = Number(ping.attempts) + 1;
      if (!error) {
        this.sql.exec("UPDATE pings SET state = 'sent', attempts = ?, error = NULL WHERE id = ?", attempts, ping.id);
        continue;
      }
      const delay = RETRY_DELAYS[attempts - 1];
      this.sql.exec(
        "UPDATE pings SET state = ?, attempts = ?, error = ?, next_at = ? WHERE id = ?",
        delay === undefined ? "failed" : "pending", attempts, error, Date.now() + (delay ?? 0), ping.id,
      );
      console.warn(JSON.stringify({ event: "forum_research_ping_failed", id: ping.id, attempts, error }));
    }
    await this.wake();
  }

  private async deliver(payload: string): Promise<string | null> {
    try {
      const response = await fetch(webhookUrl(this.env)!, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.env.FORUM_RESEARCH_WEBHOOK_KEY!.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...JSON.parse(payload), sent_at: new Date().toISOString() }),
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
      });
      void response.body?.cancel().catch(() => {});
      return response.ok ? null : `Grok Bot answered ${response.status}`;
    } catch {
      return "Could not reach Grok Bot";
    }
  }

  /**
   * Returns a result per source, or an error when the whole submission is wrong. Safe to retry.
   * `checks` holds what we found when we opened and graded each URL. `auto` is on when the question publishes on its own.
   */
  async submit(input: Submission, knownUrls: string[], auto = false, checks: Record<string, SourceCheck> = {}): Promise<{ results: SourceResult[] } | { error: string }> {
    const now = Date.now();
    const slug = input.question_slug;
    const [ping] = input.event_id ? this.rows("SELECT slug FROM pings WHERE id = ? AND type != 'test'", input.event_id) : [];
    if (input.event_id && !ping) return { error: "We never sent that event_id. Use null for something you found yourself." };
    if (ping && ping.slug !== slug && slug !== null) return { error: `That event was about "${ping.slug}".` };
    if (slug === null && !input.suggested_question) return { error: "Set question_slug, or fill in suggested_question." };
    if (input.status === "found" && !input.sources.length) return { error: 'Add a source, or use the status "nothing_found".' };
    if (input.status !== "found" && input.sources.length) return { error: 'Use the status "found" when you send sources.' };

    const id = input.event_id && slug !== null ? `sub_${input.event_id}` : `sub_${crypto.randomUUID()}`;
    const known = new Set(knownUrls.map(urlKey));
    const [today] = this.rows("SELECT COUNT(*) AS total, COUNT(DISTINCT CASE WHEN slug = '' THEN submission_id END) AS ideas FROM sources WHERE created_at > ?", now - DAY);
    let total = Number(today.total);
    const [autoToday] = this.rows("SELECT COUNT(*) AS total FROM sources WHERE created_at > ? AND json_extract(data, '$.auto') = 1", now - DAY);
    let autoTotal = Number(autoToday.total);
    const ideasFull = slug === null && Number(today.ideas) >= MAX_IDEAS_PER_DAY;

    const results = input.sources.map((source): SourceResult => {
      const problem = sourceProblem(source, now);
      if (problem) return { url: source.url, status: "rejected", reason: problem };
      const key = urlKey(source.url)!;
      if (known.has(key)) return { url: source.url, status: "duplicate", reason: "Already on the page." };
      const [existing] = this.rows("SELECT submission_id, state FROM sources WHERE slug = ? AND url_key = ?", slug ?? "", key);
      if (existing) {
        return existing.submission_id === id && (existing.state === "pending" || existing.state === "auto")
          ? { url: source.url, status: existing.state === "auto" ? "published" : "needs_review" }
          : { url: source.url, status: "duplicate", reason: "Already sent." };
      }
      if (ideasFull) return { url: source.url, status: "rejected", reason: `Send ${MAX_IDEAS_PER_DAY} new question ideas a day at most.` };
      if (total >= MAX_SOURCES_PER_DAY) return { url: source.url, status: "rejected", reason: "Daily limit reached. Try again tomorrow." };
      total += 1;
      const { problem: unconfirmed, grade } = checks[source.url] ?? { problem: "We didn't check the link.", grade: null };
      const held = slug === null || !auto ? null : autoPublishProblem(source)
        ?? unconfirmed
        ?? (grade ? null : "Jev couldn't grade it.")
        ?? (grade!.failed.length ? `Jev wasn't sure: ${grade!.failed.join(", and ")}.` : null)
        ?? (autoTotal >= MAX_AUTO_PER_DAY ? `${MAX_AUTO_PER_DAY} already went live on their own today.` : null);
      const live = slug !== null && auto && held === null;
      if (live) autoTotal += 1;
      this.sql.exec(
        "INSERT INTO sources (id, submission_id, slug, url_key, data, state, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
        `src_${crypto.randomUUID()}`, id, slug ?? "", key, JSON.stringify({ ...source, held, grade, auto: live ? 1 : 0 }), live ? "auto" : "pending", now,
      );
      return live
        ? { url: source.url, status: "published" }
        : { url: source.url, status: "needs_review", ...(held && { reason: held }) };
    });

    // A repeat of something with no event_id adds nothing new, so don't log it twice.
    const repeat = !input.event_id && results.length > 0 && results.every((result) => result.status === "duplicate" || result.status === "rejected");
    if (!repeat) {
      this.sql.exec(
        `INSERT INTO submissions (id, event_id, slug, status, suggested_answer_change, suggested_question, notes, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT (id) DO UPDATE SET status = excluded.status, notes = excluded.notes,
           suggested_answer_change = excluded.suggested_answer_change, suggested_question = excluded.suggested_question`,
        id, input.event_id, slug, input.status, input.suggested_answer_change, input.suggested_question, input.notes, now,
      );
    }
    if (slug !== null && input.status !== "failed") {
      this.sql.exec(
        `INSERT INTO questions (slug, seen, last_activity_at, last_checked_at) VALUES (?, '[]', ?, ?)
         ON CONFLICT (slug) DO UPDATE SET last_checked_at = excluded.last_checked_at`,
        slug, now, now,
      );
    }
    return { results };
  }

  async checks(): Promise<Record<string, { last_checked_at: string | null; due: boolean }>> {
    const now = Date.now();
    return Object.fromEntries(this.rows("SELECT * FROM questions").map((row) => {
      const checked = row.last_checked_at === null ? null : Number(row.last_checked_at);
      return [String(row.slug), {
        last_checked_at: checked === null ? null : new Date(checked).toISOString(),
        due: checked === null || now - checked >= checkInterval(now - Number(row.last_activity_at)),
      }];
    }));
  }

  private sources(where: string, ...values: SqlStorageValue[]): SourceRow[] {
    return this.rows(
      `SELECT s.*, b.suggested_question, b.suggested_answer_change, b.notes FROM sources s
       LEFT JOIN submissions b ON b.id = s.submission_id WHERE ${where}`, ...values,
    ).map((row) => ({
      ...(JSON.parse(String(row.data)) as SourceRow),
      id: String(row.id),
      question_slug: row.slug ? String(row.slug) : null,
      suggested_question: row.suggested_question as string | null,
      suggested_answer_change: row.suggested_answer_change as string | null,
      notes: row.notes as string | null,
      held: (JSON.parse(String(row.data)) as Partial<SourceRow>).held ?? null,
      grade: (JSON.parse(String(row.data)) as Partial<SourceRow>).grade ?? null,
      state: row.state as SourceRow["state"],
      reason: row.reason as string | null,
      created_at: Number(row.created_at),
      reviewed_at: row.reviewed_at === null ? null : Number(row.reviewed_at),
    }));
  }

  /** Everything on the question pages, newest first. */
  async live(): Promise<LiveSource[]> {
    return this.sources("s.slug != '' AND s.state IN ('auto', 'kept') ORDER BY s.created_at DESC LIMIT 500").map((source) => ({
      id: source.id,
      question_slug: source.question_slug!,
      url: source.url,
      title: source.title,
      author: source.author,
      published_at: source.published_at,
      effect: source.effect,
      summary: source.summary,
      why: source.why,
      reviewed: source.state === "kept",
      added: new Date(source.created_at).toISOString().slice(0, 10),
    }));
  }

  async feedback(since: number) {
    return this.sources("s.state IN ('kept', 'dropped', 'done') AND s.reviewed_at >= ? ORDER BY s.reviewed_at DESC LIMIT 100", since).map((source) => ({
      url: source.url,
      question_slug: source.question_slug,
      decision: source.state === "dropped" ? "dropped" : "kept",
      reason: source.reason,
      reviewed_at: new Date(source.reviewed_at!).toISOString(),
    }));
  }

  async inbox() {
    const activity: Activity[] = this.rows(`
      SELECT p.id, p.type AS kind, p.slug, p.payload, p.state, p.error, b.status AS result, b.notes, b.suggested_answer_change, p.created_at AS at
        FROM pings p LEFT JOIN submissions b ON b.event_id = p.id
      UNION ALL
      SELECT id, 'check', slug, NULL, 'checked', NULL, status, notes, suggested_answer_change, created_at FROM submissions WHERE event_id IS NULL
      ORDER BY at DESC LIMIT 15
    `).map((row) => {
      const payload = row.payload ? (JSON.parse(String(row.payload)) as Ping) : null;
      return {
        id: String(row.id),
        kind: row.kind as Activity["kind"],
        question_slug: row.slug as string | null,
        text: payload?.request ?? payload?.post?.text ?? null,
        state: row.state as Activity["state"],
        error: row.error as string | null,
        result: row.result as Activity["result"],
        notes: row.notes as string | null,
        suggested_answer_change: row.suggested_answer_change as string | null,
        at: Number(row.at),
      };
    });
    // How often Jev's grade matched what Nick or Lucy decided.
    const graded = this.sources("s.slug != '' AND s.state IN ('kept', 'dropped') AND s.reviewed_at IS NOT NULL ORDER BY s.reviewed_at DESC LIMIT 1000").filter((source) => source.grade);
    return {
      jev: { decided: graded.length, agreed: graded.filter((source) => (source.grade!.failed.length === 0) === (source.state === "kept")).length },
      webhookReady: this.configured(),
      pending: this.sources("s.state = 'pending' ORDER BY s.created_at DESC LIMIT 100"),
      auto: this.sources("s.state = 'auto' ORDER BY s.created_at DESC LIMIT 100"),
      kept: this.sources("s.state = 'kept' ORDER BY s.reviewed_at DESC LIMIT 30"),
      switches: Object.fromEntries(this.rows("SELECT slug, auto_publish FROM settings WHERE auto_publish IS NOT NULL").map((row) => [String(row.slug), row.auto_publish === 1])),
      activity,
    };
  }

  /** `pending` and `auto` undo a decision. `done` clears a kept question idea off the list. */
  async decide(id: string, state: SourceRow["state"], reason: string | null, reviewer: string) {
    const [row] = this.rows("SELECT id FROM sources WHERE id = ?", id);
    if (!row) return false;
    if (state === "done") {
      this.sql.exec("UPDATE sources SET state = 'done' WHERE id = ? AND state = 'kept' AND slug = ''", id);
    } else if (state === "pending" || state === "auto") {
      this.sql.exec(
        `UPDATE sources SET state = ?, reason = NULL, reviewed_by = NULL, reviewed_at = NULL
         WHERE id = ? AND (? = 'pending' OR json_extract(data, '$.auto') = 1)`, state, id, state,
      );
    } else {
      this.sql.exec("UPDATE sources SET state = ?, reason = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?", state, reason, reviewer, Date.now(), id);
    }
    return true;
  }
}

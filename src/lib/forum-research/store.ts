import { DurableObject } from "cloudflare:workers";
import type { SourceCheck } from "./review";
import {
  autoPublishProblem,
  sourceProblem,
  urlKey,
  type Activity,
  type FeedQuestion,
  type LiveReply,
  type LiveSource,
  type Ping,
  type ReplyPerson,
  type ReplyRow,
  type RequestAnswer,
  type RequestState,
  type ResearchRequest,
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
/** Stops the form from filling the inbox with spam. */
const MAX_WAITING_REPLIES = 100;
/** How long an agent gets to pick a request up, and to finish it before it has to renew. */
const START_WITHIN = 2 * HOUR;
const CLAIM_LASTS = HOUR;
/** Times we send a request before a person has to step in. */
const MAX_TRIES = 3;

type Row = Record<string, SqlStorageValue>;
type StoredAnswer = RequestAnswer & { answered_by: string | null };

/** Leaves out who answered. */
const publicAnswer = ({ question, answer }: StoredAnswer): RequestAnswer => ({ question, answer });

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
      CREATE TABLE IF NOT EXISTS requests (
        event_id TEXT PRIMARY KEY, state TEXT NOT NULL DEFAULT 'open', worker TEXT, check_at INTEGER,
        tries INTEGER NOT NULL DEFAULT 1, answers TEXT NOT NULL DEFAULT '[]', updated_at INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS replies (
        id TEXT PRIMARY KEY, slug TEXT NOT NULL, name TEXT NOT NULL, linkedin TEXT NOT NULL, text TEXT NOT NULL,
        state TEXT NOT NULL DEFAULT 'pending', person TEXT, pinged INTEGER NOT NULL DEFAULT 0,
        reviewed_by TEXT, reviewed_at INTEGER, created_at INTEGER NOT NULL
      );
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
    if (type !== "test") this.sql.exec("INSERT INTO requests (event_id, updated_at) VALUES (?, ?)", id, now);
    return id;
  }

  private configured() {
    return Boolean(webhookUrl(this.env) && this.env.FORUM_RESEARCH_WEBHOOK_KEY?.trim());
  }

  /** Pings wait here until the webhook is set up. The hourly sync wakes them once it is. */
  private async wake() {
    if (!this.configured()) return;
    const [next] = this.rows(`SELECT MIN(at) AS at FROM (
      SELECT next_at AS at FROM pings WHERE state = 'pending'
      UNION ALL SELECT check_at FROM requests WHERE state IN ('open', 'claimed') AND check_at IS NOT NULL
    )`);
    if (typeof next?.at === "number") await this.ctx.storage.setAlarm(Math.max(next.at, Date.now()));
  }

  async alarm() {
    if (!this.configured()) return;
    this.reopenQuiet();
    const due = this.rows("SELECT * FROM pings WHERE state = 'pending' AND next_at <= ? ORDER BY created_at LIMIT 10", Date.now());
    for (const ping of due) {
      const [work] = this.rows("SELECT state, tries, answers FROM requests WHERE event_id = ?", ping.id);
      // Someone found it with list_requests before we got to send it.
      if (work && work.state !== "open") {
        this.sql.exec("UPDATE pings SET state = 'sent', error = NULL WHERE id = ?", ping.id);
        continue;
      }
      const answers = work ? (JSON.parse(String(work.answers)) as StoredAnswer[]).map(publicAnswer) : [];
      const error = await this.deliver({
        ...(JSON.parse(String(ping.payload)) as Omit<Ping, "sent_at">),
        ...(work && { try: Number(work.tries) }),
        ...(answers.length > 0 && { answers }),
      });
      const attempts = Number(ping.attempts) + 1;
      if (!error) {
        this.sql.exec("UPDATE pings SET state = 'sent', attempts = ?, error = NULL WHERE id = ?", attempts, ping.id);
        // It may have been claimed or finished while we were sending it.
        this.sql.exec("UPDATE requests SET check_at = ? WHERE event_id = ? AND state = 'open'", Date.now() + START_WITHIN, ping.id);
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

  private async deliver(payload: Omit<Ping, "sent_at">): Promise<string | null> {
    try {
      const response = await fetch(webhookUrl(this.env)!, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.env.FORUM_RESEARCH_WEBHOOK_KEY!.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ ...payload, sent_at: new Date().toISOString() }),
        redirect: "manual",
        signal: AbortSignal.timeout(15_000),
      });
      void response.body?.cancel().catch(() => {});
      return response.ok ? null : `Grok Bot answered ${response.status}`;
    } catch {
      return "Could not reach Grok Bot";
    }
  }

  /** Sends a request again when nobody started or finished it in time, up to MAX_TRIES. */
  private reopenQuiet() {
    const now = Date.now();
    for (const row of this.rows("SELECT event_id, tries FROM requests WHERE state IN ('open', 'claimed') AND check_at <= ?", now)) {
      if (Number(row.tries) >= MAX_TRIES) {
        this.sql.exec("UPDATE requests SET state = 'stalled', worker = NULL, check_at = NULL, updated_at = ? WHERE event_id = ?", now, row.event_id);
      } else {
        this.sendAgain(String(row.event_id), Number(row.tries) + 1);
      }
    }
  }

  private sendAgain(id: string, tries: number) {
    const now = Date.now();
    this.sql.exec("UPDATE requests SET state = 'open', worker = NULL, check_at = NULL, tries = ?, updated_at = ? WHERE event_id = ?", tries, now, id);
    this.sql.exec("UPDATE pings SET state = 'pending', attempts = 0, next_at = ?, error = NULL WHERE id = ?", now, id);
  }

  private readRequests(where: string, ...values: SqlStorageValue[]): ResearchRequest[] {
    return this.rows(
      `SELECT r.*, p.type, p.slug, p.payload, p.created_at, b.notes FROM requests r
       JOIN pings p ON p.id = r.event_id LEFT JOIN submissions b ON b.id = 'sub_' || r.event_id WHERE ${where}`, ...values,
    ).map((row) => {
      const payload = JSON.parse(String(row.payload)) as Ping;
      return {
        event_id: String(row.event_id),
        event: row.type as Ping["event"],
        state: row.state as RequestState,
        question_slug: row.slug as string | null,
        request: payload.request ?? null,
        post: payload.post?.text ?? null,
        worker: row.worker as string | null,
        claimed_until: row.state === "claimed" ? new Date(Number(row.check_at)).toISOString() : null,
        try: Number(row.tries),
        answers: (JSON.parse(String(row.answers)) as StoredAnswer[]).map(publicAnswer),
        notes: row.notes as string | null,
        asked_at: new Date(Number(row.created_at)).toISOString(),
      };
    });
  }

  /** Work that isn't finished, oldest first. */
  async unfinished() {
    return this.readRequests("r.state IN ('open', 'claimed', 'blocked', 'stalled') ORDER BY p.created_at LIMIT 50");
  }

  /** Why this worker can't act on a request, or the request when it can. */
  private available(id: string, worker: string): { request: ResearchRequest } | { error: string } {
    const [request] = this.readRequests("r.event_id = ?", id);
    if (!request) return { error: "We don't have a request with that event_id." };
    if (request.state === "done" || request.state === "closed") return { error: "That request is finished. There's nothing left to do." };
    if (request.state === "failed") return { error: "That request was marked as failed. Nick or Lucy has to send it again." };
    if (request.state === "claimed" && Date.parse(request.claimed_until!) > Date.now() && request.worker !== worker) {
      return { error: `${request.worker} is already on it until ${request.claimed_until}.` };
    }
    return { request };
  }

  /** Gives one agent a request for an hour. Nobody else can take it until then. */
  async claim(id: string, worker: string, renew: boolean): Promise<{ request: ResearchRequest } | { error: string }> {
    const found = this.available(id, worker);
    if ("error" in found) return found;
    const { request } = found;
    if (request.state === "blocked") return { error: "That request is waiting for an answer from Nick or Lucy. We'll send it again when they reply." };
    const active = request.state === "claimed" && Date.parse(request.claimed_until!) > Date.now();
    if (active && !renew) return { error: `A run called ${worker} is already on it until ${request.claimed_until}. If that's this run, set renew to true. If not, stop here.` };
    if (!active && renew) return { error: "Your claim ran out. Claim it again without renew." };
    this.sql.exec(
      "UPDATE requests SET state = 'claimed', worker = ?, check_at = ?, updated_at = ? WHERE event_id = ?",
      worker, Date.now() + CLAIM_LASTS, Date.now(), id,
    );
    await this.wake();
    return { request: this.readRequests("r.event_id = ?", id)[0] };
  }

  /** Parks a request until Nick or Lucy answers. Asking again replaces the open question. */
  async block(id: string, worker: string, question: string): Promise<{ status: "blocked" } | { error: string }> {
    const found = this.available(id, worker);
    if ("error" in found) return found;
    const answers = this.answers(id).filter((item) => item.answer !== null);
    answers.push({ question, answer: null, answered_by: null });
    this.sql.exec(
      "UPDATE requests SET state = 'blocked', worker = ?, check_at = NULL, answers = ?, updated_at = ? WHERE event_id = ?",
      worker, JSON.stringify(answers), Date.now(), id,
    );
    return { status: "blocked" };
  }

  private answers(id: string): StoredAnswer[] {
    const [row] = this.rows("SELECT answers FROM requests WHERE event_id = ?", id);
    return row ? (JSON.parse(String(row.answers)) as StoredAnswer[]) : [];
  }

  /** Answers a blocked request and sends it out again. */
  async answer(id: string, text: string, reviewer: string) {
    const [row] = this.rows("SELECT state FROM requests WHERE event_id = ?", id);
    if (row?.state !== "blocked") return false;
    const answers = this.answers(id).map((item) => (item.answer === null ? { ...item, answer: text, answered_by: reviewer } : item));
    this.sql.exec("UPDATE requests SET answers = ? WHERE event_id = ?", JSON.stringify(answers), id);
    this.sendAgain(id, 1);
    await this.wake();
    return true;
  }

  /** `again` restarts a request that stalled or failed. `close` drops one that needs us. */
  async settle(id: string, action: "again" | "close") {
    const [row] = this.rows("SELECT state FROM requests WHERE event_id = ?", id);
    const states = action === "again" ? ["stalled", "failed"] : ["stalled", "failed", "blocked"];
    if (!states.includes(String(row?.state))) return false;
    if (action === "again") {
      this.sendAgain(id, 1);
      await this.wake();
    } else {
      this.sql.exec("UPDATE requests SET state = 'closed', check_at = NULL, updated_at = ? WHERE event_id = ?", Date.now(), id);
    }
    return true;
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
    // When every source was rejected the request stays open, so the agent can fix and resend them.
    const landed = input.status !== "found" || results.some((result) => result.status !== "rejected");
    if (ping && slug !== null && landed) {
      this.sql.exec(
        "UPDATE requests SET state = ?, check_at = NULL, updated_at = ? WHERE event_id = ? AND state != 'done'",
        input.status === "failed" ? "failed" : "done", now, input.event_id,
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

  private replies(where: string, ...values: SqlStorageValue[]): ReplyRow[] {
    return this.rows(`SELECT * FROM replies WHERE ${where}`, ...values).map((row) => ({
      id: String(row.id),
      question_slug: row.slug ? String(row.slug) : null,
      name: String(row.name),
      linkedin: String(row.linkedin),
      text: String(row.text),
      state: row.state as ReplyRow["state"],
      person: row.person ? (JSON.parse(String(row.person)) as ReplyPerson) : null,
      created_at: Number(row.created_at),
      reviewed_at: row.reviewed_at === null ? null : Number(row.reviewed_at),
    }));
  }

  /** Saves what a visitor sent. Nothing shows up on the site until a person publishes it. */
  async addReply(input: Pick<ReplyRow, "question_slug" | "name" | "linkedin" | "text" | "person">): Promise<"added" | "duplicate" | "full"> {
    const slug = input.question_slug ?? "";
    const [same] = this.rows("SELECT id FROM replies WHERE slug = ? AND linkedin = ? AND text = ?", slug, input.linkedin, input.text);
    if (same) return "duplicate";
    const [waiting] = this.rows("SELECT COUNT(*) AS total FROM replies WHERE state = 'pending'");
    if (Number(waiting.total) >= MAX_WAITING_REPLIES) return "full";
    this.sql.exec(
      "INSERT INTO replies (id, slug, name, linkedin, text, person, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
      `reply_${crypto.randomUUID()}`, slug, input.name, input.linkedin, input.text, input.person && JSON.stringify(input.person), Date.now(),
    );
    return "added";
  }

  async reply(id: string): Promise<ReplyRow | null> {
    return this.replies("id = ?", id)[0] ?? null;
  }

  /** Publishes, drops or puts back a reply. The first time one goes live, Grok Bot hears about it. */
  async decideReply(id: string, state: ReplyRow["state"], reviewer: string, question?: FeedQuestion): Promise<ReplyRow | null> {
    const [row] = this.rows("SELECT pinged, text FROM replies WHERE id = ?", id);
    if (!row) return null;
    const now = Date.now();
    this.sql.exec(
      "UPDATE replies SET state = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ?",
      state, state === "pending" ? null : reviewer, state === "pending" ? null : now, id,
    );
    if (state === "live" && question && row.pinged === 0) {
      this.sql.exec("UPDATE replies SET pinged = 1 WHERE id = ?", id);
      this.sql.exec("UPDATE questions SET last_activity_at = ? WHERE slug = ?", now, question.slug);
      this.addPing("reply.created", now, { question, text: String(row.text) });
      await this.wake();
    }
    return this.reply(id);
  }

  /** Links everything sent from this LinkedIn profile to its person in the CRM. */
  async linkPerson(linkedin: string, person: ReplyPerson) {
    this.sql.exec("UPDATE replies SET person = ? WHERE linkedin = ?", JSON.stringify(person), linkedin);
  }

  /** Replies on the question pages, newest first. */
  async liveReplies(): Promise<LiveReply[]> {
    const day = (value: number) => new Date(value).toISOString().slice(0, 10);
    return this.replies("state = 'live' AND slug != '' ORDER BY created_at DESC LIMIT 500").map((reply) => ({
      id: reply.id,
      question_slug: reply.question_slug!,
      name: reply.name,
      linkedin: reply.linkedin,
      text: reply.text,
      date: day(reply.created_at),
      added: day(reply.reviewed_at!),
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
      SELECT p.id, p.type AS kind, p.slug, p.payload, p.state, p.error, b.status AS result, b.notes, b.suggested_answer_change, r.state AS work, r.worker, p.created_at AS at
        FROM pings p LEFT JOIN submissions b ON b.id = 'sub_' || p.id LEFT JOIN requests r ON r.event_id = p.id
      UNION ALL
      SELECT id, 'check', slug, NULL, 'checked', NULL, status, notes, suggested_answer_change, NULL, NULL, created_at FROM submissions WHERE event_id IS NULL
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
        work: row.work as Activity["work"],
        worker: row.worker as string | null,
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
      replies: this.replies("state = 'pending' ORDER BY created_at DESC LIMIT 100"),
      liveReplies: this.replies("state = 'live' ORDER BY reviewed_at DESC LIMIT 50"),
      needsUs: this.readRequests("r.state IN ('blocked', 'stalled', 'failed') ORDER BY r.updated_at DESC LIMIT 50"),
      pending: this.sources("s.state = 'pending' ORDER BY s.created_at DESC LIMIT 100"),
      auto: this.sources("s.state = 'auto' ORDER BY s.created_at DESC LIMIT 100"),
      kept: this.sources("s.state = 'kept' ORDER BY s.reviewed_at DESC LIMIT 30"),
      switches: Object.fromEntries(this.rows("SELECT slug, auto_publish FROM settings WHERE auto_publish IS NOT NULL").map((row) => [String(row.slug), row.auto_publish === 1])),
      activity,
    };
  }

  /** Publishes sources still waiting for review. Question ideas have no page to go on, so they stay. */
  async publishAll(items: Array<{ id: string; reason?: string }>, reviewer: string) {
    for (const { id, reason } of items) {
      this.sql.exec(
        "UPDATE sources SET state = 'kept', reason = ?, reviewed_by = ?, reviewed_at = ? WHERE id = ? AND state = 'pending' AND slug != ''",
        reason || null, reviewer, Date.now(), id,
      );
    }
  }

  /** Undoes `publishAll`. Anything dropped since then stays dropped. */
  async unpublishAll(ids: string[]) {
    for (const id of ids) {
      this.sql.exec("UPDATE sources SET state = 'pending', reason = NULL, reviewed_by = NULL, reviewed_at = NULL WHERE id = ? AND state = 'kept'", id);
    }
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

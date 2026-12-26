import { DatabaseSync } from "node:sqlite";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sourceProblem, urlKey, type FeedQuestion, type SourceInput, type Submission } from "../../src/lib/forum-research/contract";
import { loadInbox } from "../../src/lib/forum-research/admin";
import { gradeSource } from "../../src/lib/forum-research/grade";
import { publicFeed } from "../../src/lib/forum-research/feed";
import { handleForumMcp, type ForumMcpEnv } from "../../src/lib/forum-research/mcp";
import { checkPage } from "../../src/lib/forum-research/verify";
import { checkInterval, ForumResearch, type ForumResearchEnv } from "../../src/lib/forum-research/store";

const NOW = Date.parse("2026-12-24T12:00:00Z");
const DAY = 86_400_000;
const KEY = "test-key-that-is-at-least-32-characters";
const WEBHOOK: ForumResearchEnv = { FORUM_RESEARCH_WEBHOOK_URL: "https://hooks.example.com/routine", FORUM_RESEARCH_WEBHOOK_KEY: "hook-key" };

const question: FeedQuestion = {
  slug: "free-vs-paid-models",
  title: "Do you need to pay?",
  topic: "Models",
  url: "https://growthcircuit.club/q/free-vs-paid-models",
  short_answer: "Usually not.",
  answer_updated_at: "2026-12-24",
  entries: [{ kind: "member", date: "2026-12-20", author: "Nick", text: "First reply", source_url: "https://growthcircuit.club/blog/a" }],
  known_urls: ["https://growthcircuit.club/blog/a", "https://example.com/known"],
};
const withEntry = (kind: "member" | "news", text: string): FeedQuestion => ({
  ...question,
  entries: [{ kind, date: "2026-12-23", author: kind === "member" ? "Lucy" : null, text, source_url: `https://example.com/${text.replaceAll(" ", "-")}` }, ...question.entries],
});
const source = (url: string, extra: Partial<SourceInput> = {}): SourceInput => ({
  url, title: "A test", author: "Alex", published_at: "2026-12-20", effect: "supports", summary: "It scored 96%.",
  why: "Backs up the answer.", quote: null, source_type: "independent_test", confidence: "high", ...extra,
});
const submission = (extra: Partial<Submission> = {}): Submission => ({
  event_id: null, question_slug: question.slug, status: "found", sources: [source("https://example.com/new")],
  suggested_answer_change: null, suggested_question: null, notes: null, ...extra,
});

/** Runs the real queries against SQLite, with the small part of the storage API the object uses. */
function createStore(env: ForumResearchEnv = WEBHOOK) {
  const db = new DatabaseSync(":memory:");
  const alarm = { at: null as number | null };
  const state = {
    storage: {
      setAlarm: async (at: number) => { alarm.at = at; },
      sql: {
        exec(query: string, ...values: never[]) {
          if (!values.length && query.includes("CREATE TABLE")) { db.exec(query); return { toArray: () => [] }; }
          const statement = db.prepare(query);
          const rows = /^\s*SELECT/i.test(query) ? statement.all(...values) : (statement.run(...values), []);
          return { toArray: () => rows };
        },
      },
    },
  };
  return { store: new ForumResearch(state as never, env), alarm };
}

const fetchMock = vi.fn<typeof fetch>();
const sentBodies = () => fetchMock.mock.calls.map(([, init]) => JSON.parse(String(init?.body)));

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  vi.spyOn(console, "warn").mockImplementation(() => {});
  fetchMock.mockReset().mockImplementation(async () => new Response("ok"));
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("source checks", () => {
  it("treats the same page as one source however it was linked", () => {
    expect(urlKey("https://www.example.com/a/?utm_source=x&b=1#top")).toBe(urlKey("https://example.com/a?b=1"));
    expect(urlKey("https://twitter.com/me/status/123?s=20")).toBe(urlKey("https://x.com/i/web/status/123"));
    expect(urlKey("https://example.com/a?id=1")).not.toBe(urlKey("https://example.com/a?id=2"));
  });

  it("rejects unsafe links, invented dates and long quotes", () => {
    for (const url of ["javascript:alert(1)", "http://example.com", "https://localhost/a", "https://user:pw@example.com", "nope"]) {
      expect(sourceProblem(source(url), NOW), url).toContain("https://");
    }
    expect(sourceProblem(source("https://example.com", { published_at: "2026-02-31" }), NOW)).toContain("real");
    expect(sourceProblem(source("https://example.com", { published_at: "2027-01-10" }), NOW)).toContain("future");
    expect(sourceProblem(source("https://example.com", { quote: "word ".repeat(41).trim() }), NOW)).toContain("40");
    expect(sourceProblem(source("https://example.com", { published_at: null }), NOW)).toBeNull();
  });
});

describe("pings to Grok Bot", () => {
  it("announces a new question once, with the key in the header", async () => {
    const { store, alarm } = createStore();
    expect(await store.sync([question])).toBe(1);
    expect(await store.sync([question])).toBe(0);
    expect(alarm.at).toBe(NOW);
    await store.alarm();
    await store.alarm();

    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://hooks.example.com/routine");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer hook-key" });
    expect(sentBodies()[0]).toMatchObject({ version: 1, event: "question.created", question: { slug: question.slug }, known_urls: question.known_urls });
  });

  it("pings once for a batch of replies, and never for news it found itself", async () => {
    const { store } = createStore();
    await store.sync([question]);
    expect(await store.sync([withEntry("news", "Outside test")])).toBe(0);
    const two = withEntry("member", "Second reply");
    two.entries.unshift({ ...two.entries[0], text: "Third reply" });
    expect(await store.sync([two])).toBe(1);
    await store.alarm();
    expect(sentBodies()[1]).toMatchObject({ event: "reply.created", actor: "member", post: { text: "Third reply\n\nSecond reply" } });
  });

  it("retries with the same event_id, then stops and can be sent again", async () => {
    const { store, alarm } = createStore();
    fetchMock.mockImplementation(async () => new Response("busy", { status: 429 }));
    const id = await store.sendTest();
    for (let run = 0; run < 8; run += 1) {
      if (alarm.at) vi.setSystemTime(alarm.at);
      await store.alarm();
    }
    expect(fetchMock).toHaveBeenCalledTimes(6);
    expect(new Set(sentBodies().map((body) => body.event_id))).toEqual(new Set([id]));
    expect((await store.inbox()).activity[0]).toMatchObject({ state: "failed", error: "Grok Bot answered 429" });

    fetchMock.mockImplementation(async () => new Response("ok"));
    await store.retryPing(id);
    await store.alarm();
    expect((await store.inbox()).activity[0]).toMatchObject({ state: "sent", error: null });
  });

  it("holds pings until the webhook is a real https address with a key", async () => {
    for (const env of [{}, { ...WEBHOOK, FORUM_RESEARCH_WEBHOOK_URL: "grokbot://app/v1/sidebar" }, { ...WEBHOOK, FORUM_RESEARCH_WEBHOOK_KEY: "" }]) {
      const { store, alarm } = createStore(env);
      await store.sendTest();
      await store.alarm();
      expect(alarm.at).toBeNull();
      expect(await store.inbox()).toMatchObject({ webhookReady: false, activity: [{ state: "pending" }] });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("submissions", () => {
  it("queues new sources, flags repeats and stays safe to retry", async () => {
    const { store } = createStore();
    const eventId = await store.requestResearch(question, "Check pricing");
    const input = submission({ event_id: eventId, sources: [source("https://example.com/new"), source("https://www.example.com/known/"), source("http://bad.com")] });
    const statuses = async () => {
      const result = await store.submit(input, question.known_urls);
      return "results" in result ? result.results.map((item) => item.status) : result.error;
    };
    expect(await statuses()).toEqual(["needs_review", "duplicate", "rejected"]);
    expect(await statuses()).toEqual(["needs_review", "duplicate", "rejected"]);
    const inbox = await store.inbox();
    expect(inbox.pending).toHaveLength(1);
    expect(inbox.activity).toHaveLength(1);
    expect(inbox.activity[0]).toMatchObject({ kind: "research.requested", result: "found" });
  });

  it("refuses mismatched or empty submissions", async () => {
    const { store } = createStore();
    const eventId = await store.requestResearch(question, "Check pricing");
    for (const input of [
      submission({ event_id: "evt_made_up" }),
      submission({ event_id: eventId, question_slug: "another-question" }),
      submission({ question_slug: null }),
      submission({ sources: [] }),
      submission({ status: "nothing_found" }),
    ]) expect(await store.submit(input, [])).toHaveProperty("error");
    expect((await store.inbox()).pending).toEqual([]);
  });

  it("limits new question ideas to two a day", async () => {
    const { store } = createStore();
    const idea = (n: number) => store.submit(submission({ question_slug: null, suggested_question: `Idea ${n}?`, sources: [source(`https://example.com/${n}`)] }), []);
    expect(await idea(1)).toMatchObject({ results: [{ status: "needs_review" }] });
    expect(await idea(2)).toMatchObject({ results: [{ status: "needs_review" }] });
    expect(await idea(3)).toMatchObject({ results: [{ status: "rejected" }] });
    vi.setSystemTime(NOW + DAY + 1);
    expect(await idea(3)).toMatchObject({ results: [{ status: "needs_review" }] });
  });

  it("reports decisions with reasons, and undo takes them back", async () => {
    const { store } = createStore();
    await store.submit(submission(), []);
    const [{ id }] = (await store.inbox()).pending;
    expect(await store.decide(id, "dropped", "Vendor post", "user-1")).toBe(true);
    expect(await store.feedback(NOW - DAY)).toEqual([expect.objectContaining({ decision: "dropped", reason: "Vendor post" })]);
    expect(JSON.stringify(await store.feedback(0))).not.toContain("user-1");
    await store.decide(id, "pending", null, "user-1");
    expect(await store.feedback(0)).toEqual([]);
    expect((await store.inbox()).pending).toHaveLength(1);
    expect(await store.decide("src_missing", "kept", null, "user-1")).toBe(false);
  });

  it("marks questions due daily at first, then less often", async () => {
    const { store } = createStore();
    await store.sync([question]);
    const due = async () => (await store.checks())[question.slug].due;
    expect(await due()).toBe(true);
    await store.submit(submission({ status: "nothing_found", sources: [] }), []);
    expect(await due()).toBe(false);
    vi.setSystemTime(NOW + DAY);
    expect(await due()).toBe(true);
    await store.submit(submission({ status: "failed", sources: [], notes: "X was down" }), []);
    expect(await due()).toBe(true);
    expect(checkInterval(DAY)).toBeLessThan(checkInterval(30 * DAY));
    expect(checkInterval(30 * DAY)).toBeLessThan(checkInterval(90 * DAY));
  });
});

describe("connector", () => {
  function createEnv(extra: Partial<ForumMcpEnv> = {}) {
    const { store } = createStore();
    const env = {
      FORUM_RESEARCH_MCP_KEY: KEY,
      ASSETS: { fetch: async () => Response.json({ questions: [question] }) },
      FORUM_RESEARCH: { idFromName: () => "forum", get: () => store },
      ...extra,
    } as unknown as ForumMcpEnv;
    return { env, store };
  }
  const post = (env: ForumMcpEnv, headers: Record<string, string>) => handleForumMcp(new Request("https://growthcircuit.club/api/forum/mcp", {
    method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", ...headers }, body: "{}",
  }), env);

  it("stays closed without the right key", async () => {
    const { env } = createEnv();
    expect((await post(env, {})).status).toBe(401);
    expect((await post(env, { authorization: "Bearer wrong" })).status).toBe(401);
    expect((await post(env, { authorization: `Bearer ${KEY}`, origin: "https://evil.example" })).status).toBe(403);
    expect((await post(createEnv({ FORUM_RESEARCH_MCP_KEY: "" }).env, { authorization: "Bearer " })).status).toBe(503);
    expect((await post(createEnv({ FORUM_RESEARCH_MCP_KEY: "short" }).env, { authorization: "Bearer short" })).status).toBe(503);
  });

  it.each(["legacy", "auto"] as const)("runs the whole loop for a real MCP client (%s)", async (mode) => {
    const { env, store } = createEnv();
    const client = new Client({ name: "grok-test", version: "1.0.0" }, { versionNegotiation: { mode } });
    await client.connect(new StreamableHTTPClientTransport(new URL("https://growthcircuit.club/api/forum/mcp"), {
      requestInit: { headers: { Authorization: `Bearer ${KEY}` } },
      fetch: (url, init) => handleForumMcp(new Request(url, init), env),
    }));
    const call = async (name: string, args: Record<string, unknown> = {}) => {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: Array<{ text: string }> };
      return { isError: Boolean(result.isError), text: result.content[0].text, data: result.isError ? null : JSON.parse(result.content[0].text) };
    };

    expect((await client.listTools()).tools.map((tool) => tool.name).sort()).toEqual(["block_request", "claim_request", "get_feedback", "get_instructions", "get_question", "list_questions", "list_requests", "submit_research"]);
    // The instructions have to mention every tool, and none that don't exist.
    const guide = (await client.callTool({ name: "get_instructions", arguments: {} }) as { content: Array<{ text: string }> }).content[0].text;
    const listed = [...guide.slice(guide.indexOf("## Connector tools")).matchAll(/^\| `(\w+)`/gm)].map((match) => match[1]);
    expect(listed.sort()).toEqual((await client.listTools()).tools.map((tool) => tool.name).sort());
    expect((await call("list_questions", { due: true })).data.questions).toHaveLength(1);
    expect((await call("get_question", { slug: question.slug })).data).toMatchObject({ known_urls: question.known_urls, last_checked_at: null });
    expect((await call("get_question", { slug: "nope" })).isError).toBe(true);
    expect((await call("submit_research", { ...submission(), status: "published" })).isError).toBe(true);
    expect((await call("submit_research", submission())).data.results).toEqual([{ url: "https://example.com/new", status: "needs_review" }]);
    expect((await call("list_questions", { due: true })).data.questions).toHaveLength(0);

    const event_id = await store.requestResearch(question, "Check pricing");
    expect((await call("list_requests")).data.requests).toMatchObject([{ event_id, state: "open", request: "Check pricing" }]);
    expect((await call("claim_request", { event_id, worker: "grok-bot" })).data.request).toMatchObject({ state: "claimed", worker: "grok-bot" });
    expect((await call("claim_request", { event_id, worker: "claude" })).isError).toBe(true);
    expect((await call("claim_request", { event_id, worker: "<script>" })).isError).toBe(true);
    expect((await call("block_request", { event_id, worker: "grok-bot", question: "Which plan?" })).data).toEqual({ status: "blocked" });
    expect((await loadInbox(env)).needsUs).toMatchObject([{ event_id, state: "blocked" }]);

    const [{ id }] = (await loadInbox(env)).pending;
    await store.decide(id, "kept", "Good test", "user-1");
    expect((await call("get_feedback")).data.decisions).toEqual([expect.objectContaining({ decision: "kept", reason: "Good test" })]);
    expect((await loadInbox(env)).kept).toHaveLength(1);
    await client.close();
  });
});

describe("publishing without review", () => {
  const QUOTE = "We ran it on 600 tickets";
  const good = (url: string, extra: Partial<SourceInput> = {}) => source(url, { quote: QUOTE, ...extra });
  const pass = { problem: null, grade: { scores: { evidence: 0.95 }, failed: [] } };
  const fail = { problem: null, grade: { scores: { ad: 0.1 }, failed: ["it reads like an ad"] } };

  it("publishes only sources that pass every check, and says why the rest wait", async () => {
    const { store } = createStore();
    const cases: Array<[SourceInput, typeof pass | typeof fail | { problem: string | null; grade: null }, string | null]> = [
      [good("https://example.com/ok"), pass, null],
      [good("https://example.com/disagrees", { effect: "challenges" }), pass, "change the answer"],
      [good("https://example.com/vendor", { source_type: "vendor" }), pass, "first-hand"],
      [good("https://example.com/unsure", { confidence: "medium" }), pass, "confident"],
      [good("https://example.com/undated", { published_at: null }), pass, "date"],
      [good("https://example.com/no-quote", { quote: null }), pass, "quote"],
      [good("https://example.com/fake-quote"), { problem: "The quote wasn't on the page when we checked.", grade: null }, "wasn't on the page"],
      [good("https://example.com/ad"), fail, "reads like an ad"],
      [good("https://example.com/no-grade"), { problem: null, grade: null }, "couldn't grade"],
    ];
    const result = await store.submit(submission({ sources: cases.map(([item]) => item) }), [], true, Object.fromEntries(cases.map(([item, check]) => [item.url, check])));
    if (!("results" in result)) throw new Error(result.error);
    for (const [index, [, , reason]] of cases.entries()) {
      expect(result.results[index].status, cases[index][0].url).toBe(reason ? "needs_review" : "published");
      if (reason) expect(result.results[index].reason).toContain(reason);
    }
    expect((await store.live()).map((item) => item.url)).toEqual(["https://example.com/ok"]);
  });

  it("holds everything when the switch is off, and stops at five a day", async () => {
    const { store } = createStore();
    expect(await store.submit(submission({ sources: [good("https://example.com/off")] }), [], false, { "https://example.com/off": pass })).toMatchObject({ results: [{ status: "needs_review" }] });
    const urls = Array.from({ length: 6 }, (_, index) => `https://example.com/${index}`);
    const result = await store.submit(submission({ sources: urls.map((url) => good(url)) }), [], true, Object.fromEntries(urls.map((url) => [url, pass])));
    expect("results" in result && result.results.map((item) => item.status)).toEqual([...Array(5).fill("published"), "needs_review"]);

    expect(await store.autoPublish(question.slug, true)).toBe(true);
    await store.setAutoPublish(question.slug, false);
    expect(await store.autoPublish(question.slug, true)).toBe(false);
  });

  it("takes a source down, puts it back and tracks how often Jev agreed", async () => {
    const { store } = createStore();
    await store.submit(submission({ sources: [good("https://example.com/a")] }), [], true, { "https://example.com/a": pass });
    const [{ id }] = (await store.inbox()).auto;
    await store.decide(id, "dropped", "Not real", "user-1");
    expect(await store.live()).toEqual([]);
    expect((await store.inbox()).jev).toEqual({ decided: 1, agreed: 0 });
    await store.decide(id, "auto", null, "user-1");
    expect(await store.live()).toMatchObject([{ reviewed: false }]);
    await store.decide(id, "kept", null, "user-1");
    expect(await store.live()).toMatchObject([{ reviewed: true }]);
    expect((await store.inbox()).jev).toEqual({ decided: 1, agreed: 1 });
  });

  it("can't be marked as published without review by hand", async () => {
    const { store } = createStore();
    await store.submit(submission(), []);
    await store.decide((await store.inbox()).pending[0].id, "auto", null, "user-1");
    expect(await store.live()).toEqual([]);
  });

  it("asks Grok Bot again only when what we're looking for changes", async () => {
    const { store } = createStore();
    await store.sync([question]);
    expect(await store.sync([{ ...question, looking_for: "People building" }])).toBe(1);
    expect(await store.sync([{ ...question, looking_for: "People building" }])).toBe(0);
    await store.alarm();
    expect(sentBodies()[1]).toMatchObject({ event: "research.requested", request: "People building" });
  });

  it("finds a quote through markup and punctuation, and reads X posts", async () => {
    fetchMock.mockImplementation(async (url) => String(url).startsWith("https://publish.x.com/")
      ? Response.json({ html: "<blockquote><p>We ran it on 600 tickets</p></blockquote>" })
      : new Response("<script>We ran it on 600 emails</script><p>We ran <b>it</b> on&nbsp;600 tickets.</p>"));
    expect(await checkPage(good("https://example.com/a"))).toMatchObject({ problem: null, excerpt: expect.stringContaining("600 tickets") });
    expect(await checkPage(good("https://x.com/me/status/123"))).toMatchObject({ problem: null });
    expect((await checkPage(good("https://example.com/a", { quote: "We ran it on 600 emails" }))).problem).toContain("wasn't on the page");
    fetchMock.mockImplementation(async () => new Response("no", { status: 403 }));
    expect(await checkPage(good("https://example.com/a"))).toEqual({ problem: "The link didn't open for our site.", excerpt: null });
  });

  it("asks Jev for each grade and never trusts a broken answer", async () => {
    const item = good("https://example.com/a", { effect: "builds" });
    const answers = (scores: Record<string, unknown>) => fetchMock.mockImplementation(async () => Response.json({ answers: Object.fromEntries(Object.entries(scores).map(([name, noul]) => [name, { noul }])) }));
    const ask = () => gradeSource(question, item, "Page text", { JEV_API_KEY: "jev-key" });
    answers({ builds: 0.95, own_work: 0.9, contradicts: 0.05, ad: 0.1 });
    expect(await ask()).toEqual({ scores: { builds: 0.95, own_work: 0.9, contradicts: 0.95, ad: 0.9 }, failed: [] });
    answers({ builds: 0.95, own_work: 0.9, contradicts: 0.05, ad: 0.9 });
    expect((await ask())?.failed).toEqual(["it reads like an ad"]);
    answers({ builds: 0.95, own_work: "yes", contradicts: 0.05, ad: 0.1 });
    expect(await ask()).toBeNull();
    fetchMock.mockClear();
    expect(await gradeSource(question, item, "Page text", {})).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("adds live sources to the public feed without our settings", async () => {
    const { store } = createStore();
    await store.submit(submission({ sources: [good("https://example.com/a", { published_at: "2026-12-22" }), good("https://example.com/known")] }), [], true, { "https://example.com/a": pass, "https://example.com/known": pass });
    const [feed] = publicFeed([{ ...question, auto_publish: true }], { sources: await store.live(), replies: [] });
    expect(feed).not.toHaveProperty("auto_publish");
    expect(feed.entries.map((item) => item.source_url)).toEqual(["https://example.com/a", "https://growthcircuit.club/blog/a"]);
  });
});

describe("requests", () => {
  const HOUR = 3_600_000;
  const setup = async () => {
    const { store, alarm } = createStore();
    const id = await store.requestResearch(question, "Check pricing");
    await store.alarm();
    const state = async () => (await store.inbox()).activity.find((item) => item.id === id)?.work;
    /** Jumps to the next alarm, the way the platform would. */
    const next = async () => { vi.setSystemTime(alarm.at!); await store.alarm(); };
    return { store, alarm, id, state, next };
  };
  const finish = (event_id: string, extra: Partial<Submission> = {}) => submission({ event_id, status: "nothing_found", sources: [], ...extra });

  it("lets one agent work at a time, and a renewal keeps it", async () => {
    const { store, alarm, id, state } = await setup();
    expect(await store.claim(id, "grok-bot", false)).toMatchObject({ request: { state: "claimed", worker: "grok-bot", request: "Check pricing" } });
    expect(await store.claim(id, "claude", false)).toHaveProperty("error");
    expect(await store.claim(id, "claude", true)).toHaveProperty("error");
    expect(await store.block(id, "claude", "Mine?")).toHaveProperty("error");
    // A second run of the same agent has to stop too.
    expect(await store.claim(id, "grok-bot", false)).toHaveProperty("error");
    vi.setSystemTime(NOW + HOUR / 2);
    expect(await store.claim(id, "grok-bot", true)).toHaveProperty("request");
    expect(alarm.at).toBe(NOW + 1.5 * HOUR);
    await store.submit(finish(id), []);
    expect(await state()).toBe("done");
    expect(await store.claim(id, "claude", false)).toHaveProperty("error");
    expect(await store.unfinished()).toEqual([]);
    vi.setSystemTime(NOW + DAY);
    await store.alarm();
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("sends a quiet request three times, then asks a person", async () => {
    const { store, id, state, next } = await setup();
    await next();
    expect(sentBodies().map((body) => body.try)).toEqual([1, 2]);
    await store.claim(id, "grok-bot", false);
    await next();
    expect(sentBodies()).toHaveLength(3);
    await next();
    expect(sentBodies()).toHaveLength(3);
    expect(await state()).toBe("stalled");
    expect((await store.inbox()).needsUs).toMatchObject([{ event_id: id, state: "stalled" }]);

    // Another agent can still pick it up, or a person can send it again.
    expect(await store.settle(id, "again")).toBe(true);
    await store.alarm();
    expect(sentBodies()).toHaveLength(4);
    expect(new Set(sentBodies().map((body) => body.event_id))).toEqual(new Set([id]));
    expect(await store.settle(id, "again")).toBe(false);
  });

  it("holds a question for a person, then sends their answer without their name", async () => {
    const { store, id, state } = await setup();
    await store.claim(id, "grok-bot", false);
    await store.block(id, "grok-bot", "Does list price count?");
    await store.block(id, "grok-bot", "Do launch prices count?");
    vi.setSystemTime(NOW + DAY);
    await store.alarm();
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(await store.claim(id, "grok-bot", false)).toHaveProperty("error");
    expect((await store.inbox()).needsUs[0].answers).toEqual([{ question: "Do launch prices count?", answer: null }]);

    expect(await store.answer(id, "Yes, but say when they end.", "someone@example.com")).toBe(true);
    expect(await store.answer(id, "Twice", "someone@example.com")).toBe(false);
    await store.alarm();
    const answers = [{ question: "Do launch prices count?", answer: "Yes, but say when they end." }];
    expect(sentBodies()[1]).toMatchObject({ event_id: id, answers });
    expect(await store.claim(id, "grok-bot", false)).toMatchObject({ request: { answers } });
    expect(JSON.stringify([sentBodies(), await store.unfinished(), await store.inbox()])).not.toContain("someone@example.com");
    expect(await state()).toBe("claimed");
  });

  it("finishes without a claim, and stays open when every source was rejected", async () => {
    const { store, id, state } = await setup();
    await store.submit(finish(id, { status: "found", sources: [source("http://bad.com")] }), []);
    expect(await state()).toBe("open");
    await store.submit(finish(id, { status: "failed", notes: "X was down" }), []);
    expect((await store.inbox()).needsUs).toMatchObject([{ state: "failed", notes: "X was down" }]);
    await store.submit(finish(id, { status: "found", sources: [source("https://example.com/new")] }), []);
    expect(await state()).toBe("done");
    // A late retry of the failure can't undo it.
    await store.submit(finish(id, { status: "failed" }), []);
    expect(await state()).toBe("done");
  });

  it("closes a request, and leaves tests out", async () => {
    const { store, id, state } = await setup();
    expect(await store.settle(id, "close")).toBe(false);
    await store.block(id, "grok-bot", "Still want this?");
    expect(await store.settle(id, "close")).toBe(true);
    expect(await state()).toBe("closed");
    expect(await store.claim(id, "grok-bot", false)).toHaveProperty("error");
    const test = await store.sendTest();
    expect(await store.unfinished()).toEqual([]);
    expect(await store.claim(test, "grok-bot", false)).toHaveProperty("error");
  });

  it("doesn't send a request someone already picked up", async () => {
    const { store } = createStore();
    const id = await store.requestResearch(question, "Check pricing");
    await store.claim(id, "claude", false);
    await store.alarm();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("keeps a claim that arrives while the ping is still being sent", async () => {
    const { store } = createStore();
    const id = await store.requestResearch(question, "Check pricing");
    fetchMock.mockImplementation(async () => { await store.claim(id, "grok-bot", false); return new Response("ok"); });
    await store.alarm();
    expect(await store.unfinished()).toMatchObject([{ state: "claimed", claimed_until: new Date(NOW + HOUR).toISOString() }]);
  });
});

describe("publishing everything in review", () => {
  it("publishes waiting sources at once, leaves question ideas, and can be undone", async () => {
    const { store } = createStore();
    await store.submit(submission({ sources: [source("https://example.com/a"), source("https://example.com/b"), source("https://example.com/c")] }), []);
    await store.submit(submission({ question_slug: null, suggested_question: "What next?", sources: [source("https://example.com/idea")] }), []);
    const { pending } = await store.inbox();
    const byUrl = (end: string) => pending.find((item) => item.url.endsWith(end))!.id;
    await store.decide(byUrl("/c"), "dropped", "Old news", "nick");

    await store.publishAll(pending.map(({ id }) => ({ id, reason: id === byUrl("/a") ? "Good test" : undefined })), "nick");
    expect((await store.live()).map((item) => item.url).sort()).toEqual(["https://example.com/a", "https://example.com/b"]);
    expect((await store.inbox()).pending.map((item) => item.url)).toEqual(["https://example.com/idea"]);
    expect((await store.inbox()).kept.find((item) => item.url.endsWith("/a"))?.reason).toBe("Good test");

    await store.decide(byUrl("/b"), "dropped", null, "lucy");
    await store.unpublishAll(pending.map(({ id }) => id));
    expect(await store.live()).toEqual([]);
    expect((await store.inbox()).pending.map((item) => item.url).sort()).toEqual(["https://example.com/a", "https://example.com/idea"]);
  });
});

describe("replies from question pages", () => {
  const reply = { question_slug: question.slug, name: "Sam Lee", linkedin: "https://www.linkedin.com/in/samlee", text: "We ran 400 calls through it and it held up.", person: null };

  it("keeps a reply off the site until someone publishes it", async () => {
    const { store } = createStore();
    expect(await store.addReply(reply)).toBe("added");
    expect(await store.addReply(reply)).toBe("duplicate");
    expect(await store.liveReplies()).toEqual([]);
    const [waiting] = (await store.inbox()).replies;
    expect(waiting).toMatchObject({ name: "Sam Lee", state: "pending", person: null });

    await store.decideReply(waiting.id, "live", "nick", question);
    expect(await store.liveReplies()).toEqual([{ id: waiting.id, question_slug: question.slug, name: "Sam Lee", linkedin: reply.linkedin, text: reply.text, date: "2026-12-24", added: "2026-12-24" }]);
    const [feed] = publicFeed([question], { sources: [], replies: await store.liveReplies() });
    expect(feed.entries[0]).toMatchObject({ kind: "member", author: "Sam Lee", source_url: `${question.url}#${waiting.id}` });

    await store.decideReply(waiting.id, "dropped", "nick", question);
    expect(await store.liveReplies()).toEqual([]);
  });

  it("tells Grok Bot once, even after an undo", async () => {
    const { store } = createStore();
    await store.addReply(reply);
    const { id } = (await store.inbox()).replies[0];
    await store.alarm();
    expect(fetchMock).not.toHaveBeenCalled();
    await store.decideReply(id, "live", "nick", question);
    await store.decideReply(id, "pending", "nick", question);
    await store.decideReply(id, "live", "nick", question);
    await store.alarm();
    expect(sentBodies()).toHaveLength(1);
    expect(sentBodies()[0]).toMatchObject({ event: "reply.created", post: { text: reply.text }, question: { slug: question.slug } });
    // Their LinkedIn stays with us.
    expect(JSON.stringify(sentBodies()[0])).not.toContain("linkedin.com");
  });

  it("keeps a new question on the list without putting it on a page", async () => {
    const { store } = createStore();
    await store.addReply({ ...reply, question_slug: null });
    const { id } = (await store.inbox()).replies[0];
    await store.decideReply(id, "live", "nick");
    expect(await store.liveReplies()).toEqual([]);
    expect((await store.inbox()).liveReplies).toMatchObject([{ id, question_slug: null }]);
    await store.decideReply(id, "done", "nick");
    expect((await store.inbox()).liveReplies).toEqual([]);
  });

  it("links everything from one LinkedIn profile to the same person", async () => {
    const { store } = createStore();
    await store.addReply(reply);
    await store.addReply({ ...reply, text: "A second thing we found out." });
    await store.linkPerson(reply.linkedin, { id: "person-1", name: "Sam Lee", role: "Growth, Acme" });
    expect((await store.inbox()).replies.map((item) => item.person?.role)).toEqual(["Growth, Acme", "Growth, Acme"]);
  });

  it("stops taking replies when 100 are waiting", async () => {
    const { store } = createStore();
    for (let index = 0; index < 100; index += 1) await store.addReply({ ...reply, text: `Reply number ${index}` });
    expect(await store.addReply(reply)).toBe("full");
  });
});

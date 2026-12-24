import { DatabaseSync } from "node:sqlite";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newsEntryYaml, sourceProblem, urlKey, type FeedQuestion, type SourceInput, type Submission } from "../../src/lib/forum-research/contract";
import { loadInbox } from "../../src/lib/forum-research/admin";
import { handleForumMcp, type ForumMcpEnv } from "../../src/lib/forum-research/mcp";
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

  it("writes a news entry that can't break out of the YAML", () => {
    const yaml = newsEntryYaml(source("https://example.com/a", { title: 'Say "hi"\n  - kind: member', summary: "Fast \u2014 and cheap." }));
    expect(yaml).toContain('title: "Say \\"hi\\"\\n  - kind: member"');
    expect(yaml).toContain('body: "Fast, and cheap."');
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

    expect((await client.listTools()).tools.map((tool) => tool.name).sort()).toEqual(["get_feedback", "get_question", "list_questions", "submit_research"]);
    expect((await call("list_questions", { due: true })).data.questions).toHaveLength(1);
    expect((await call("get_question", { slug: question.slug })).data).toMatchObject({ known_urls: question.known_urls, last_checked_at: null });
    expect((await call("get_question", { slug: "nope" })).isError).toBe(true);
    expect((await call("submit_research", { ...submission(), status: "published" })).isError).toBe(true);
    expect((await call("submit_research", submission())).data.results).toEqual([{ url: "https://example.com/new", status: "needs_review" }]);
    expect((await call("list_questions", { due: true })).data.questions).toHaveLength(0);

    const [{ id }] = (await loadInbox(env)).pending;
    await store.decide(id, "kept", "Good test", "user-1");
    expect((await call("get_feedback")).data.decisions).toEqual([expect.objectContaining({ decision: "kept", reason: "Good test" })]);
    expect((await loadInbox(env)).kept).toHaveLength(1);
    await client.close();
  });

  it("drops a kept source from the list once its link is on the page", async () => {
    const { env, store } = createEnv();
    await store.submit(submission(), []);
    await store.decide((await store.inbox()).pending[0].id, "kept", null, "user-1");
    env.ASSETS = { fetch: async () => Response.json({ questions: [{ ...question, known_urls: ["https://example.com/new/"] }] }) } as never;
    expect((await loadInbox(env)).kept).toEqual([]);
  });
});

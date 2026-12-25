import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  syncCrmPerson: vi.fn(),
}));

vi.mock("@astrojs/cloudflare/handler", () => ({ handle: vi.fn() }));
vi.mock("@/lib/auth-email-hook", () => ({ handleSupabaseAuthEmailHook: vi.fn() }));
vi.mock("@/lib/buzz-server", () => ({ notifyBuzzOfSubmission: vi.fn() }));
vi.mock("@/lib/crm-sync", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/crm-sync")>()),
  syncCrmPerson: mocks.syncCrmPerson,
}));

import { handle } from "@astrojs/cloudflare/handler";
import worker, { consumeCrmSync } from "./worker";

function message(body: unknown, attempts = 1) {
  return {
    id: "message-1",
    body,
    attempts,
    ack: vi.fn(),
    retry: vi.fn(),
  } as unknown as Message<unknown>;
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.syncCrmPerson.mockResolvedValue({ synced: true, loopsId: "loops-1" });
});

describe("CRM queue consumer", () => {
  it("acknowledges queued work without syncing when the kill switch is off", async () => {
    const queued = message({ personId: "person-1" });

    await consumeCrmSync(queued, { CRM_SYNC_ENABLED: "false" } as unknown as Env);

    expect(mocks.syncCrmPerson).not.toHaveBeenCalled();
    expect(queued.ack).toHaveBeenCalledOnce();
    expect(queued.retry).not.toHaveBeenCalled();
  });

  it("syncs and acknowledges a valid message when enabled", async () => {
    const queued = message({ personId: "person-1" });
    const env = { CRM_SYNC_ENABLED: "true" } as unknown as Env;

    await consumeCrmSync(queued, env);

    expect(mocks.syncCrmPerson).toHaveBeenCalledWith("person-1", env);
    expect(queued.ack).toHaveBeenCalledOnce();
  });

  it("retries a failed sync with backoff", async () => {
    const queued = message({ personId: "person-1" }, 2);
    mocks.syncCrmPerson.mockRejectedValue(new Error("LOOPS_REQUEST_FAILED"));

    await consumeCrmSync(queued, { CRM_SYNC_ENABLED: "true" } as unknown as Env);

    expect(queued.ack).not.toHaveBeenCalled();
    expect(queued.retry).toHaveBeenCalledWith({ delaySeconds: 60 });
  });
});


describe("Profound bot rendering", () => {
  const env = {
    ASSETS: { fetch: vi.fn(async () => new Response(null, { status: 404 })) },
    PROFOUND_CONCIERGE_KEY: "test-key",
  } as unknown as Env;
  const ctx = {} as ExecutionContext;
  const home = "https://growthcircuit.club/";
  const assistant = { "user-agent": "ChatGPT-User", accept: "text/html" };

  beforeEach(() => {
    vi.mocked(handle).mockImplementation(async () => new Response("origin"));
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it("streams the Profound response and forwards only approved headers", async () => {
    const headers = { ...assistant, "x-concierge-host": "untrusted.example", "x-private": "private" };
    const upstream = vi.fn<typeof fetch>().mockResolvedValue(new Response("rendered", {
      headers: { "x-concierge-cache": "HIT" },
    }));
    vi.stubGlobal("fetch", upstream);

    const response = await worker.fetch(new Request(home, { headers }), env, ctx);

    expect(await response.text()).toBe("rendered");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("x-concierge-cache")).toBe("HIT");
    expect(upstream).toHaveBeenCalledOnce();
    const [url, init] = upstream.mock.calls[0];
    expect(url).toBe("https://concierge.tryprofound.com/v1/concierge");
    expect(init).toMatchObject({ method: "GET", redirect: "manual", cache: "no-store" });
    expect(Object.fromEntries(new Headers(init?.headers))).toEqual({
      ...assistant,
      "x-concierge-api-key": "test-key",
      "x-concierge-host": "growthcircuit.club",
      "x-concierge-url": "/",
    });
  });

  it.each([
    new Request(home, { headers: { "user-agent": "Mozilla/5.0" } }),
    new Request(home, { headers: { "user-agent": "Googlebot/2.1" } }),
    new Request(home, { headers: assistant, method: "POST" }),
    new Request(home, { headers: { ...assistant, cookie: "session=example" } }),
    new Request(home, { headers: { ...assistant, authorization: "Bearer example" } }),
    new Request(home, { headers: { ...assistant, "x-concierge-request": "1" } }),
    new Request(home + "auth", { headers: assistant }),
    new Request(home + "q/marketing-engineer-salary", { headers: assistant }),
    new Request(home + "jobs", { headers: assistant }),
    new Request(home + "blog", { headers: assistant }),
    new Request(home + "blog/rss.xml", { headers: assistant }),
    new Request(home + "?variant=example", { headers: assistant }),
    new Request("https://www.growthcircuit.club/", { headers: assistant }),
  ])("keeps excluded requests on the origin", async (request) => {
    const upstream = vi.fn();
    vi.stubGlobal("fetch", upstream);

    const response = await worker.fetch(request, env, ctx);

    expect(upstream).not.toHaveBeenCalled();
    expect(await response.text()).toBe("origin");
    expect(response.headers.has("x-concierge-cdn-failover")).toBe(false);
  });

  it("sends assistants to Profound for blog posts", async () => {
    const upstream = vi.fn<typeof fetch>().mockResolvedValue(new Response("rendered"));
    const assets = { fetch: vi.fn(async () => new Response("asset")) };
    vi.stubGlobal("fetch", upstream);
    const post = home + "blog/decision-model-evals-with-jev";
    const withAssets = { ...env, ASSETS: assets } as unknown as Env;

    const response = await worker.fetch(new Request(post, { headers: assistant }), withAssets, ctx);

    expect(await response.text()).toBe("rendered");
    expect(new Headers(upstream.mock.calls[0][1]?.headers).get("x-concierge-url")).toBe("/blog/decision-model-evals-with-jev");
    expect(assets.fetch).not.toHaveBeenCalled();

    upstream.mockResolvedValue(new Response(null, { status: 503 }));
    const fallback = await worker.fetch(new Request(post, { headers: assistant }), withAssets, ctx);
    expect(await fallback.text()).toBe("asset");
  });

  it("serves the origin while the secret is unset", async () => {
    const upstream = vi.fn();
    vi.stubGlobal("fetch", upstream);

    const response = await worker.fetch(new Request(home, { headers: assistant }), {} as Env, ctx);

    expect(upstream).not.toHaveBeenCalled();
    expect(await response.text()).toBe("origin");
  });

  it("serves the origin after a Profound failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("unavailable", { status: 503 })));

    const response = await worker.fetch(new Request(home, { headers: assistant }), env, ctx);

    expect(await response.text()).toBe("origin");
    expect(response.headers.get("x-concierge-cdn-failover")).toBe("1");
  });

  it("serves the origin if Profound response headers time out", async () => {
    vi.useFakeTimers();
    const upstream = vi.fn<typeof fetch>().mockImplementation((_url, init) => new Promise((_resolve, reject) => {
      init?.signal?.addEventListener("abort", () => reject(init.signal?.reason), { once: true });
    }));
    vi.stubGlobal("fetch", upstream);

    const result = worker.fetch(new Request(home, { headers: assistant }), env, ctx);
    await vi.advanceTimersByTimeAsync(2_000);

    const response = await result;
    expect(await response.text()).toBe("origin");
    expect(response.headers.get("x-concierge-cdn-failover")).toBe("1");
  });

  it.each([301, 404, 429])("passes upstream status %s through", async (status) => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("upstream", { status })));

    const response = await worker.fetch(new Request(home, { headers: assistant }), env, ctx);

    expect(response.status).toBe(status);
    expect(await response.text()).toBe("upstream");
  });
});


describe("Profound Agent Analytics", () => {
  const host = "https://growthcircuit.club";
  const ctx = { waitUntil: vi.fn<(task: Promise<unknown>) => void>() } as unknown as ExecutionContext;
  const analyticsEnv = {
    ASSETS: { fetch: vi.fn<(request: Request) => Promise<Response>>() },
    PROFOUND_LOG_INGESTION_TOKEN: "test-log-token",
  } as unknown as Parameters<typeof worker.fetch>[1];

  beforeEach(() => {
    vi.mocked(analyticsEnv.ASSETS.fetch).mockImplementation(async () => new Response(null, { status: 404 }));
    vi.mocked(handle).mockImplementation(async () => new Response("origin"));
  });

  afterEach(() => vi.unstubAllGlobals());

  it("sends public asset metadata in the background and returns the same response", async () => {
    const asset = new Response(new TextEncoder().encode("words"), { headers: { "content-length": "5" } });
    vi.mocked(analyticsEnv.ASSETS.fetch).mockResolvedValueOnce(asset);
    const ingest = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", ingest);
    const request = new Request(host + "/llms.txt?utm_source=example&token=private", {
      headers: {
        "cf-connecting-ip": "192.0.2.9",
        "user-agent": "ExampleBot",
        referer: "https://example.com/page?access_token=private",
        cookie: "session=private",
      },
    });

    expect(await worker.fetch(request, analyticsEnv, ctx)).toBe(asset);
    await vi.mocked(ctx.waitUntil).mock.calls[0][0];
    expect(await asset.text()).toBe("words");
    expect(ingest).toHaveBeenCalledOnce();
    const [url, init] = ingest.mock.calls[0];
    expect(url).toBe("https://artemis.api.tryprofound.com/v1/logs/cloudflare_worker");
    expect(init?.redirect).toBe("manual");
    expect(new Headers(init?.headers).get("x-api-key")).toBe("test-log-token");
    expect(JSON.parse(String(init?.body))).toEqual([{
      timestamp: expect.any(Number),
      host: "growthcircuit.club",
      method: "GET",
      pathname: "/llms.txt",
      query_params: { utm_source: "example" },
      ip: "192.0.2.9",
      userAgent: "ExampleBot",
      referer: "https://example.com",
      bytes: 24,
      status: 200,
    }]);
  });

  it("records the rendered response when the same assistant request uses both integrations", async () => {
    const rendered = new Response("rendered", { headers: { "x-concierge-cache": "HIT" } });
    const upstream = vi.fn<typeof fetch>()
      .mockResolvedValueOnce(rendered)
      .mockResolvedValueOnce(new Response(null, { status: 202 }));
    vi.stubGlobal("fetch", upstream);
    const request = new Request(host + "/", { headers: { "user-agent": "chatgpt-user" } });

    const response = await worker.fetch(request, {
      ...analyticsEnv,
      PROFOUND_CONCIERGE_KEY: "test-concierge-key",
    }, ctx);
    await vi.mocked(ctx.waitUntil).mock.calls[0][0];

    expect(await response.text()).toBe("rendered");
    expect(response.headers.get("x-concierge-cache")).toBe("HIT");
    expect(upstream).toHaveBeenCalledTimes(2);
    const [url, init] = upstream.mock.calls[1];
    expect(url).toBe("https://artemis.api.tryprofound.com/v1/logs/cloudflare_worker");
    expect(JSON.parse(String(init?.body))).toEqual([
      expect.objectContaining({ pathname: "/", status: 200, userAgent: "chatgpt-user" }),
    ]);
  });

  it.each([
    ["/api/newsletter", {}],
    ["/%61uth/confirm", {}],
    ["/people/claim", {}],
    ["/people/edit", {}],
    ["/newsletter/confirm", {}],
    ["/media/community/private", {}],
    ["/sitemap-community.xml", {}],
    ["/", { "x-concierge-request": "1" }],
    ["/", { authorization: "Bearer private" }],
  ])("keeps excluded traffic out of Agent Analytics (%s)", async (path, headers) => {
    const ingest = vi.fn();
    vi.stubGlobal("fetch", ingest);

    await worker.fetch(new Request(host + path, { headers }), analyticsEnv, ctx);

    expect(ctx.waitUntil).not.toHaveBeenCalled();
    expect(ingest).not.toHaveBeenCalled();
  });

  it("keeps serving the origin if analytics is unavailable", async () => {
    const log = vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network failure")));
    try {
      const response = await worker.fetch(new Request(host), analyticsEnv, ctx);
      await expect(vi.mocked(ctx.waitUntil).mock.calls[0][0]).resolves.toBeUndefined();
      expect(await response.text()).toBe("origin");
    } finally {
      log.mockRestore();
    }
  });
});

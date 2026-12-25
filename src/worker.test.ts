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


describe("AI assistants", () => {
  it.each(["/", "/blog/decision-model-evals-with-jev"])("get our own page for %s", async (path) => {
    const outside = vi.fn();
    vi.stubGlobal("fetch", outside);
    const env = { ASSETS: { fetch: vi.fn(async () => new Response("our page")) } } as unknown as Env;

    const response = await worker.fetch(
      new Request("https://growthcircuit.club" + path, { headers: { "user-agent": "ChatGPT-User" } }),
      env,
      {} as ExecutionContext,
    );

    expect(await response.text()).toBe("our page");
    expect(outside).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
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

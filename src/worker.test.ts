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
  const env = { PROFOUND_CONCIERGE_KEY: "test-key" } as unknown as Env;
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

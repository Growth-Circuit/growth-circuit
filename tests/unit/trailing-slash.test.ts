import { describe, expect, it, vi } from "vitest";

vi.mock("astro:middleware", () => ({
  defineMiddleware: <T>(handler: T) => handler,
}));

import { getCanonicalNoTrailingSlashUrl, onRequest } from "@/middleware";

const HOST = "https://growthcircuit.club";

describe("getCanonicalNoTrailingSlashUrl", () => {
  it.each([
    ["/about/", "GET", `${HOST}/about`],
    ["/newsletter/", "GET", `${HOST}/newsletter`],
    ["/newsletter/?type=events", "GET", `${HOST}/newsletter?type=events`],
    ["/blog/foo/", "GET", `${HOST}/blog/foo`],
    ["/blog/foo/?utm_source=profound&ref=1", "HEAD", `${HOST}/blog/foo?utm_source=profound&ref=1`],
    ["/events/", "GET", `${HOST}/events`],
    ["/jobs/", "GET", `${HOST}/jobs`],
    ["/show-and-tell/", "GET", `${HOST}/show-and-tell`],
    ["/this-week/", "GET", `${HOST}/this-week`],
    ["/people/", "GET", `${HOST}/people`],
    ["/people/nick-lafferty/", "HEAD", `${HOST}/people/nick-lafferty`],
    ["/about///", "GET", `${HOST}/about`],
  ])("canonicalizes %s (%s) to %s", (path, method, expected) => {
    const result = getCanonicalNoTrailingSlashUrl(new URL(`${HOST}${path}`), method);
    expect(result?.toString()).toBe(expected);
  });

  it.each([
    ["/", "GET"],
    ["/", "HEAD"],
    ["/about", "GET"],
    ["/about/", "POST"],
    ["/about/", "PUT"],
    ["/about/", "DELETE"],
    ["/api/newsletter/", "GET"],
    ["/api/profiles/", "GET"],
    ["/_astro/chunk.js/", "GET"],
    ["/_astro/page/", "GET"],
    ["/fonts/inter.woff2/", "GET"],
    ["/hosts/nick.jpg/", "GET"],
    ["/growth-circuit-icon-800.png/", "GET"],
    ["/llms.txt/", "GET"],
    ["/blog/rss.xml/", "GET"],
    ["/people/claim/", "GET"],
    ["/people/edit/", "GET"],
    ["/people/admin/", "GET"],
    ["/community/", "GET"],
    ["/auth/", "GET"],
    ["/newsletter/confirm/", "GET"],
  ])("skips %s (%s)", (path, method) => {
    expect(getCanonicalNoTrailingSlashUrl(new URL(`${HOST}${path}`), method)).toBeNull();
  });
});

describe("middleware trailing-slash redirects", () => {
  function invokeMiddleware(path: string, method = "GET", isPrerendered = false) {
    const next = vi.fn(async () => new Response("ok", { status: 200 }));
    const context = {
      request: new Request(`${HOST}${path}`, { method }),
      isPrerendered,
      locals: {},
      cookies: {
        get: vi.fn(),
        set: vi.fn(),
      },
    };
    const handler = onRequest as unknown as (
      ctx: typeof context,
      nextFn: typeof next,
    ) => Promise<Response>;
    return { next, promise: handler(context, next) };
  }

  it("does not redirect during Astro build prerendering", async () => {
    const call = invokeMiddleware("/this-week/", "GET", true);
    const res = await call.promise;
    expect(res.status).toBe(200);
    expect(call.next).toHaveBeenCalledOnce();
  });

  it("returns 301 without trailing slash and preserves query string on GET and HEAD", async () => {
    const getCall = invokeMiddleware("/newsletter/?type=events", "GET");
    const getRes = await getCall.promise;
    expect(getRes.status).toBe(301);
    expect(getRes.headers.get("Location")).toBe(`${HOST}/newsletter?type=events`);
    expect(getCall.next).not.toHaveBeenCalled();

    const headCall = invokeMiddleware("/about/", "HEAD");
    const headRes = await headCall.promise;
    expect(headRes.status).toBe(301);
    expect(headRes.headers.get("Location")).toBe(`${HOST}/about`);
    expect(headCall.next).not.toHaveBeenCalled();
  });

  it("passes through root and non-trailing-slash public pages", async () => {
    const rootCall = invokeMiddleware("/", "GET");
    const rootRes = await rootCall.promise;
    expect(rootRes.status).toBe(200);
    expect(rootCall.next).toHaveBeenCalledOnce();

    const aboutCall = invokeMiddleware("/about", "GET");
    const aboutRes = await aboutCall.promise;
    expect(aboutRes.status).toBe(200);
    expect(aboutCall.next).toHaveBeenCalledOnce();
  });

  it("preserves existing redirects like /people/claim/ -> /people/contribute", async () => {
    const claimCall = invokeMiddleware("/people/claim/", "GET");
    const claimRes = await claimCall.promise;
    expect(claimRes.status).toBe(302);
    expect(claimRes.headers.get("Location")).toBe(`${HOST}/people/contribute`);
    expect(claimCall.next).not.toHaveBeenCalled();

    const communityCall = invokeMiddleware("/community/", "GET");
    const communityRes = await communityCall.promise;
    expect(communityRes.status).toBe(302);
    expect(communityRes.headers.get("Location")).toBe(`${HOST}/#community`);
    expect(communityCall.next).not.toHaveBeenCalled();
  });
});

import { describe, expect, it } from "vitest";
import { citationWindowDays, getPageCitations, type CitationsFile } from "@/lib/citations";
import bundled from "@/data/citations.json";

const sample: CitationsFile = {
  _meta: {
    synced_at: "2026-12-25T12:00:00+00:00",
    window_days: 180,
    window_start: "2026-06-28",
    window_end: "2026-12-25",
    category_id: "05b91c89-0c9e-4e5e-bcd3-c9d2003097f2",
    category: "NYC Marketing Events",
    hostname: "growthcircuit.club",
    threshold: 1,
    url_count: 2,
    total_citations: 12,
  },
  pages: {
    "/q/free-vs-paid-decision-models": {
      total: 12,
      total_formatted: "12",
      by_engine: { ChatGPT: 8, Perplexity: 4 },
      top_engine: "ChatGPT",
      top_engines_formatted: "ChatGPT 8 · Perplexity 4",
    },
    "/q/zero-count": {
      total: 0,
      total_formatted: "0",
      by_engine: {},
      top_engine: "",
      top_engines_formatted: "",
    },
  },
};

describe("page citations", () => {
  it("returns a record when the page has at least one citation", () => {
    expect(getPageCitations("/q/free-vs-paid-decision-models", sample)).toMatchObject({
      total: 12,
      top_engine: "ChatGPT",
    });
  });

  it("normalizes case and a trailing slash before lookup", () => {
    expect(getPageCitations("/Q/Free-Vs-Paid-Decision-Models/", sample)?.total).toBe(12);
  });

  it("returns null when the path is missing or the total is 0", () => {
    expect(getPageCitations("/q/missing-page", sample)).toBeNull();
    expect(getPageCitations("/q/zero-count", sample)).toBeNull();
  });

  it("reads the committed file, which currently has no /q/ citations", () => {
    expect(bundled.pages).toEqual({});
    expect(getPageCitations("/q/free-vs-paid-decision-models")).toBeNull();
    expect(citationWindowDays()).toBe(180);
  });
});

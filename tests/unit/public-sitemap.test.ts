import { describe, expect, it } from "vitest";
import { includeInSitemap } from "../../src/lib/public-sitemap.mjs";

describe("public sitemap filter", () => {
  it("keeps /about and drops private routes", () => {
    expect(includeInSitemap("https://growthcircuit.club/about")).toBe(true);
    expect(includeInSitemap("https://growthcircuit.club/about/")).toBe(true);
    expect(includeInSitemap("https://growthcircuit.club/newsletter")).toBe(true);
    expect(includeInSitemap("https://growthcircuit.club/blog/how-we-run-growth-circuit-with-grok-bot")).toBe(true);
    expect(includeInSitemap("https://growthcircuit.club/q/free-vs-paid-decision-models")).toBe(true);
    expect(includeInSitemap("https://growthcircuit.club/newsletter/confirm")).toBe(false);
    expect(includeInSitemap("https://growthcircuit.club/community")).toBe(false);
    expect(includeInSitemap("https://growthcircuit.club/people/claim")).toBe(false);
    expect(includeInSitemap("https://growthcircuit.club/blog/rss.xml")).toBe(false);
  });
});

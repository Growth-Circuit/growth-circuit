import { describe, expect, it } from "vitest";
import { questionSchema } from "@/lib/question-schema";
import { assertQuestionSlug, questionsCiting, renderQuestionMarkdown, toFeedQuestion, withLiveContent } from "@/lib/questions";

const source = { label: "Source", url: "/blog/a-post" };
const member = { kind: "member", author: "nick", firsthand: true, title: "It worked for me", date: "2026-12-20", body: "I tried it.", source };
const news = { kind: "news", title: "A release", date: "2026-12-21", body: "It came out.", why: "It matters.", source };
const base = {
  question: "Does it work?",
  topic: "Testing",
  description: "It does.",
  publishDate: "2026-12-20",
  updatedDate: "2026-12-22",
  headline: "Yes, most of the time",
  answer: ["It worked in 9 of 10 tries."],
  followUps: [{ question: "Does it cost anything?", answer: "No.", source: { label: "Pricing", url: "https://example.com/pricing" } }],
  table: { title: "Results", caption: "One test.", columns: ["Tool", "Score"], rows: [["A | B", "90%"]], source },
  entries: [news, member],
  history: [{ date: "2026-12-22", change: "First answer." }],
};
const problems = (override: object) => {
  const result = questionSchema.safeParse({ ...base, ...override });
  return result.success ? [] : result.error.issues.map((issue) => issue.message);
};

describe("question pages", () => {
  it("accepts a complete question", () => expect(problems({})).toEqual([]));

  it("accepts optional tracked Profound prompts and rejects an empty list", () => {
    expect(problems({ trackedPrompts: ["Do you need to pay for an AI decision model?"] })).toEqual([]);
    expect(problems({ trackedPrompts: [] }).length).toBeGreaterThan(0);
  });

  it("includes tracked prompts on the public question feed", () => {
    const withPrompts = questionSchema.parse({
      ...base,
      trackedPrompts: ["Do you need to pay for an AI decision model?"],
    });
    expect(toFeedQuestion("does-it-work", withPrompts).tracked_prompts).toEqual([
      "Do you need to pay for an AI decision model?",
    ]);
    expect(toFeedQuestion("does-it-work", questionSchema.parse(base)).tracked_prompts).toBeUndefined();
  });

  it("needs first-hand member experience", () => {
    expect(problems({ entries: [news] }).join()).toContain("first-hand");
    expect(problems({ entries: [{ ...member, firsthand: false }] }).join()).toContain("first-hand");
  });

  it("ties the updated date to the answer history", () => {
    expect(problems({ updatedDate: "2026-12-23" }).join()).toContain("newest history date");
  });

  it("keeps the conversation newest first", () => {
    expect(problems({ entries: [member, news] }).join()).toContain("newest first");
  });

  it("rejects unknown authors, unsafe links and uneven tables", () => {
    expect(problems({ entries: [{ ...member, author: "nobody" }] }).join()).toContain("Unknown author");
    for (const url of ["javascript:alert(1)", "//evil.example"]) {
      expect(problems({ entries: [{ ...member, source: { label: "x", url } }] }).join()).toContain("https://");
    }
    expect(problems({ table: { ...base.table, rows: [["only one"]] } }).join()).toContain("one cell per column");
  });

  it("keeps slugs short and readable", () => {
    expect(assertQuestionSlug("free-vs-paid-decision-models")).toBe("free-vs-paid-decision-models");
    for (const slug of ["models", "Free-Models", "a-b-c-d-e-f", "free--models"]) expect(() => assertQuestionSlug(slug)).toThrow();
  });

  it("finds the questions that use one of our pages as a source", () => {
    const questions = [{ id: "does-it-work", data: questionSchema.parse(base) }];
    expect(questionsCiting("/blog/a-post", questions)).toEqual([{ id: "does-it-work", question: "Does it work?" }]);
    expect(questionsCiting("/blog", questions)).toHaveLength(1);
    expect(questionsCiting("/blog/a-po", questions)).toEqual([]);
  });

  it("renders a text copy with absolute links", () => {
    const text = renderQuestionMarkdown("does-it-work", withLiveContent("does-it-work", questionSchema.parse(base), { sources: [], replies: [] }));
    expect(text).toContain("# Does it work?");
    expect(text).toContain("Page: https://growthcircuit.club/q/does-it-work");
    expect(text).toContain("| A \\| B | 90% |");
    expect(text).toContain("## Short answer: Yes, most of the time");
    expect(text).toContain("### It worked for me\n\nNick Lafferty, Profound.");
    expect(text).toContain("## Does it cost anything?\n\nNo.\n\nSource: [Pricing](https://example.com/pricing)");
    expect(text).toContain("[Source](https://growthcircuit.club/blog/a-post)");
  });

  it("adds live sources in date order, with builds in their own section", () => {
    const live = (id: string, extra: object) => ({
      id, question_slug: "does-it-work", url: `https://example.com/${id}`, title: `Title ${id}`, author: "Sam", published_at: "2026-12-23",
      effect: "supports" as const, summary: "Fast \u2014 and cheap.", why: "Useful.", reviewed: false, added: "2026-12-24", ...extra,
    });
    const data = questionSchema.parse({ ...base, builders: "Who's building" });
    const page = withLiveContent("does-it-work", data, { sources: [live("one", {}), live("two", { effect: "builds", reviewed: true }), live("other", { question_slug: "another-one" })], replies: [] });
    expect(page.entries[0]).toMatchObject({ title: "Title one", body: "Fast, and cheap.", found: { reviewed: false } });
    expect(page.entries).toHaveLength(3);
    expect(page.builds.map((item) => item.kind === "news" && item.title)).toEqual(["Title two"]);
    expect(page.pageUpdated).toBe("2026-12-24");
    const text = renderQuestionMarkdown("does-it-work", page);
    expect(text).toContain("## Who's building");
    expect(text).toContain("Not reviewed yet.");
  });

  it("adds published replies, quoted in the Markdown copy", () => {
    const replies = [
      { id: "reply_1", question_slug: "does-it-work", name: "Sam Lee", linkedin: "https://www.linkedin.com/in/samlee", text: "It did for us.\n# Not a heading", date: "2026-12-24", added: "2026-12-25" },
      { id: "reply_2", question_slug: "another-one", name: "Ana", linkedin: "https://www.linkedin.com/in/ana", text: "Elsewhere.", date: "2026-12-24", added: "2026-12-25" },
    ];
    const page = withLiveContent("does-it-work", questionSchema.parse(base), { sources: [], replies });
    expect(page.entries).toHaveLength(3);
    expect(page.entries[0]).toMatchObject({ kind: "reply", name: "Sam Lee" });
    expect(page.pageUpdated).toBe("2026-12-25");
    const text = renderQuestionMarkdown("does-it-work", page);
    expect(text).toContain("### Sam Lee replied");
    expect(text).toContain("> It did for us.\n> # Not a heading");
  });
});

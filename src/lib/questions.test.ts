import { describe, expect, it } from "vitest";
import { questionSchema } from "@/lib/question-schema";
import { assertQuestionSlug, renderQuestionMarkdown } from "@/lib/questions";

const source = { label: "Source", url: "/blog/a-post" };
const member = { kind: "member", author: "nick", firsthand: true, date: "2026-12-20", body: "I tried it.", source };
const news = { kind: "news", title: "A release", date: "2026-12-21", body: "It came out.", why: "It matters.", source };
const base = {
  question: "Does it work?",
  topic: "Testing",
  description: "It does.",
  publishDate: "2026-12-20",
  updatedDate: "2026-12-22",
  answer: ["Yes."],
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

  it("renders a text copy with absolute links", () => {
    const text = renderQuestionMarkdown("does-it-work", questionSchema.parse(base));
    expect(text).toContain("# Does it work?");
    expect(text).toContain("Page: https://growthcircuit.club/q/does-it-work");
    expect(text).toContain("| A \\| B | 90% |");
    expect(text).toContain("### Nick Lafferty, Profound");
    expect(text).toContain("[Source](https://growthcircuit.club/blog/a-post)");
  });
});

import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { homepageFaq } from "@/data/homepage-faq";
import { cleanPostMarkdown, homepageCopy, renderHomeMarkdown, renderPostMarkdown } from "./page-markdown";

const plain = (html: string) => html.replaceAll("&amp;", "&").replace(/\s+/g, " ");

describe("homepage Markdown", () => {
  it("uses the same words as the homepage", () => {
    const page = plain(readFileSync("src/pages/index.astro", "utf8"));
    const lines = [homepageCopy.heading, homepageCopy.events, homepageCopy.hosts, ...homepageCopy.ways.flat()];
    for (const line of lines) expect(page).toContain(line);
  });

  it("carries the title, FAQ and site links", () => {
    const text = renderHomeMarkdown();
    expect(text).toMatch(/^# Growth Circuit \| /);
    for (const item of homepageFaq) expect(text).toContain(`### ${item.question}\n\n${item.answer}`);
    for (const path of ["events", "jobs", "blog", "newsletter", "q"]) expect(text).toContain(`(https://growthcircuit.club/${path})`);
  });
});

describe("post Markdown", () => {
  it("turns post HTML into Markdown and keeps code as written", () => {
    const body = [
      '<aside class="section-takeaway">',
      '  <p class="section-takeaway-label">Sample note</p>',
      '  <p>See <a href="/jobs">jobs</a>.</p>',
      "</aside>",
      "",
      '  <img src="/blog/a/img/1.png" alt="A chart" width="10" />',
      "",
      "[Up](#top) and `<p>[x](/y)</p>`",
      "",
      "```html",
      '<p class="keep">hi</p>',
      "```",
    ].join("\n");
    const text = cleanPostMarkdown(body, "/blog/a");
    expect(text).toContain("**Sample note**");
    expect(text).toContain("See [jobs](https://growthcircuit.club/jobs).");
    expect(text).toContain("![A chart](https://growthcircuit.club/blog/a/img/1.png)");
    expect(text).toContain("[Up](https://growthcircuit.club/blog/a#top) and `<p>[x](/y)</p>`");
    expect(text).toContain('<p class="keep">hi</p>');
  });

  const posts = readdirSync("src/content/blog").filter((name) => name.endsWith(".md") && name !== "README.md");
  it.each(posts)("leaves no HTML or relative links in %s", (name) => {
    const source = readFileSync(`src/content/blog/${name}`, "utf8").replace(/^---[\s\S]*?\n---\n/, "");
    const text = renderPostMarkdown({
      path: `/blog/${name.slice(0, -3)}`,
      data: { title: "T", description: "D", publishDate: "2026-12-01", updatedDate: "2026-12-01" },
      body: source,
      authors: [{ name: "Nick Lafferty" }],
      questions: [],
    });
    const prose = text.replace(/^```[\s\S]*?^```$/gm, "").replace(/`[^`\n]+`/g, "");
    expect(prose).not.toMatch(/<\/?[a-z][^>]*>/i);
    expect(prose).not.toMatch(/\]\((?:\/|#)/);
    for (const heading of source.match(/^## .+$/gm) ?? []) expect(text).toContain(heading);
  });
});

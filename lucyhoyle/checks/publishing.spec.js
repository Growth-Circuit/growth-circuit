import { copyFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, expect } from "@playwright/test";
import { build } from "vite";
import { loadContent } from "../content.js";
import { topics } from "../content.config.js";
import config, { publishing } from "../vite.config.js";

function fixture(info) {
  const directory = info.outputPath("content");
  mkdirSync(join(directory, "blog"), { recursive: true });
  for (const topic of Object.values(topics)) {
    copyFileSync(`content/${topic}.md`, join(directory, `${topic}.md`));
  }
  return directory;
}

test("a Markdown post reaches the Library, article and every agent format; drafts stay out", async ({ page }, info) => {
  const directory = fixture(info);
  function post(slug, title, date, draft) {
    writeFileSync(join(directory, "blog", `${slug}.md`), `---
title: "${title}"
date: ${date}
category: Marketing
draft: ${draft}
---

## What changed

This is **${slug}**.

<script>alert(1)</script>
`);
  }
  post("older", "Earlier article", "2026-12-01", false);
  post("newer", "Writing & research", "2026-12-02", false);
  post("unpublished", "Private draft", "2026-12-03", true);
  post("_example", "Excluded example", "2026-12-04", false);

  // Build in memory so test posts never reach dist/ or the Pages upload.
  const bundle = await build({
    configFile: false, logLevel: "silent", plugins: [publishing(directory)],
    build: { ...config.build, write: false },
  });
  const output = new Map(bundle.output.map(file => [file.fileName, file.source ?? file.code]));
  for (const [name, source] of output) {
    expect(`${name} ${source}`).not.toMatch(/Private draft|unpublished|Excluded example|_example/);
  }
  const json = JSON.parse(output.get("profile.json"));
  const writing = json.sections.find(section => section.id === "writing");
  expect(writing.links.slice(0, 2).map(link => link.label)).toEqual(["Writing & research", "Earlier article"]);
  expect(output.get("llms.txt")).toContain("[Writing & research](https://lucyhoyle.com/blog/newer/)");
  expect(output.get("agents/index.html")).toContain('href="/blog/newer/"');
  expect(output.get("blog/newer/index.md")).toContain("This is **newer**.");

  for (const path of ["/", "/blog/newer/"]) {
    await page.route(path, route => route.fulfill({ contentType: "text/html", body: output.get(path.slice(1) + "index.html") }));
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator("#library .sign").click();
  await page.getByRole("link", { name: "Writing & research" }).click();
  await expect(page).toHaveURL(/\/blog\/newer\/$/);
  await expect(page.locator("h1")).toHaveText("Writing & research");
  await expect(page.locator("article strong")).toHaveText("newer");
  await expect(page.locator("article script")).toHaveCount(0);
  await expect(page.locator("time")).toHaveText("2 December 2026");
});

test("invalid metadata stops publication with a filename and field", ({}, info) => {
  const directory = fixture(info);
  for (const [field, invalid] of [
    ["date", "date: 2026-02-30\ndraft: false"],
    ["draft", "date: 2026-02-01"],
    ["draft", 'date: 2026-02-01\ndraft: "false"'],
  ]) {
    writeFileSync(join(directory, "blog", "invalid.md"), `---\ntitle: Test\n${invalid}\n---\nBody`);
    expect(() => loadContent(directory)).toThrow(new RegExp(`invalid\\.md:.*${field}`, "s"));
  }
});

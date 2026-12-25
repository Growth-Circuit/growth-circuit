import { expect, test } from "@playwright/test";

const path = "/q/free-vs-paid-decision-models";

test("question page puts the answer first and the conversation right after it", async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Do you need to pay for an AI decision model like Jev?");
  expect((await page.locator("article h2").allTextContents()).slice(0, 2)).toEqual(["Usually not, if you send fewer than 1,000 requests a day", "The conversation"]);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://growthcircuit.club${path}`);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator(".q-citation")).toHaveCount(0);

  const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
  expect(schemas.find((schema) => schema["@type"] === "WebPage")?.mainEntity?.["@type"]).toBe("Question");
});

test("every question fits narrow screens, shows its answer first and links to real headings", async ({ page, request }) => {
  const { questions } = await (await request.get("/q/index.json")).json() as { questions: Array<{ slug: string }> };
  const links = new Set<string>();
  for (const { slug } of questions) {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto(`/q/${slug}`);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${slug} ${width}`).toBeLessThanOrEqual(0);
      await expect(page.locator(".q-answer p").first()).toBeInViewport();
    }
    for (const href of await page.locator(".q-source").evaluateAll((items) => items.map((item) => item.getAttribute("href")!))) links.add(href);
  }
  await page.goto("/q");
  await expect(page.locator(".blog-index-card")).toHaveCount(questions.length);
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `/q ${width}`).toBeLessThanOrEqual(0);
  }
  // Links to our own pages have to point at a heading or page that exists.
  for (const href of links) {
    if (!href.startsWith("/")) continue;
    expect((await request.get(href)).status(), href).toBe(200);
    await page.goto(href);
    const id = href.split("#")[1];
    if (id) await expect(page.locator(`[id="${id}"]`), href).toHaveCount(1);
  }
});

test("related posts and the jobs page link to their questions", async ({ page }) => {
  for (const [from, to] of [
    ["/blog/decision-model-evals-with-jev", path],
    ["/blog/how-we-run-growth-circuit-with-grok-bot", "/q/run-several-ai-agents"],
    ["/blog/how-ai-pilled-marketers-use-ai", "/q/what-marketing-engineers-build"],
    ["/jobs", "/q/marketing-engineer-salary"],
    ["/", "/q"],
  ]) {
    await page.goto(from);
    await expect(page.locator(`a[href="${to}"]`).first(), from).toBeVisible();
  }
});

test("question page has a text copy and is listed for crawlers", async ({ request }) => {
  const text = await request.get(`${path}.md`);
  expect(text.status()).toBe(200);
  expect(text.headers()["content-type"]).toContain("text/markdown");
  expect(await text.text()).toContain("## Short answer");
  expect(await (await request.get("/llms.txt")).text()).toContain(`https://growthcircuit.club${path}`);
  const sitemap = await (await request.get("/sitemap-0.xml")).text();
  expect(sitemap).toContain(`<loc>https://growthcircuit.club${path}</loc>`);
  expect(sitemap).toMatch(/<loc>https:\/\/growthcircuit\.club\/q\/?<\/loc>/);
});

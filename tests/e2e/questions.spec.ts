import { expect, test } from "@playwright/test";

const path = "/q/free-vs-paid-decision-models";

test("question page puts the answer first and the conversation right after it", async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Do you need to pay for an AI decision model?");
  expect((await page.locator("article h2").allTextContents()).slice(0, 2)).toEqual(["Short answer", "The conversation"]);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://growthcircuit.club${path}`);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);

  const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
  expect(schemas.find((schema) => schema["@type"] === "WebPage")?.mainEntity?.["@type"]).toBe("Question");

  // Every source link on this site points at a heading or page that exists.
  for (const href of new Set(await page.locator(".q-source").evaluateAll((links) => links.map((link) => link.getAttribute("href")!)))) {
    if (!href.startsWith("/")) continue;
    await page.goto(href);
    const id = href.split("#")[1];
    if (id) await expect(page.locator(`[id="${id}"]`), href).toHaveCount(1);
  }
});

test("question page fits narrow screens and shows the answer without scrolling", async ({ page }) => {
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${width}`).toBeLessThanOrEqual(0);
    await expect(page.locator(".q-answer p").first()).toBeInViewport();
  }
});

test("question page has a text copy and is listed for crawlers", async ({ request }) => {
  const text = await request.get(`${path}.md`);
  expect(text.status()).toBe(200);
  expect(text.headers()["content-type"]).toContain("text/markdown");
  expect(await text.text()).toContain("## Short answer");
  expect(await (await request.get("/llms.txt")).text()).toContain(`https://growthcircuit.club${path}`);
  expect(await (await request.get("/sitemap-0.xml")).text()).toContain(`https://growthcircuit.club${path}`);
});

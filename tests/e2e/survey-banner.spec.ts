import { expect, test } from "@playwright/test";

const resultsUrl = "/blog/how-ai-pilled-marketers-use-ai/";
const resultsTitle = "How AI is splitting marketing into builders and tastemakers";

test("the homepage links to the results even after dismissing the original survey", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("gc-ai-survey-banner", "dismissed"));
  await page.goto("/");
  const banner = page.getByRole("region", { name: "Survey announcement" });
  const header = page.locator(".gc-header");
  await expect(banner).toBeVisible();
  await expect(banner).toContainText(resultsTitle);

  const link = banner.getByRole("link", { name: resultsTitle });
  await expect(link).toHaveAttribute("href", resultsUrl);
  await expect(link).not.toHaveAttribute("target");

  const bannerBox = await banner.boundingBox();
  const headerBox = await header.boundingBox();
  expect(bannerBox!.y).toBeLessThan(headerBox!.y);

  const hitTarget = await banner.locator(".survey-banner-copy").evaluate((copy) => {
    const rect = copy.getBoundingClientRect();
    const target = document.elementFromPoint(rect.left + 12, rect.top + rect.height / 2);
    return target?.closest("a")?.getAttribute("href") ?? "";
  });
  expect(hitTarget).toBe(resultsUrl);

  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 844 });
    const fit = await banner.locator(".survey-banner-copy").evaluate((copy) => {
      const lineHeight = parseFloat(getComputedStyle(copy).lineHeight);
      const range = document.createRange();
      range.selectNodeContents(copy);
      const text = range.getBoundingClientRect();
      return {
        lines: Math.round(copy.getBoundingClientRect().height / lineHeight),
        textRight: text.right,
        clipped: copy.scrollWidth > copy.clientWidth + 1,
      };
    });
    expect(fit.clipped, `${width}px clipped`).toBe(false);
    expect(fit.textRight, `${width}px`).toBeLessThanOrEqual(width);
    expect(fit.lines, `${width}px`).toBeLessThanOrEqual(width >= 760 ? 1 : 2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBe(width);
  }

  await link.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(resultsTitle);
  await expect(page.locator(".survey-banner")).toHaveCount(0);
  await page.goBack();
  await banner.getByRole("button", { name: "Dismiss announcement" }).click();
  await expect(banner).toBeHidden();
  await page.reload();
  await expect(page.getByRole("region", { name: "Survey announcement" })).toBeHidden();
  await expect(page.locator(".gc-header")).toBeVisible();
});

test("other pages link to the study above the header and share dismissal", async ({ page }) => {
  const banner = page.getByRole("region", { name: "Survey announcement" });
  for (const path of ["/events", "/blog/", "/blog/how-our-weekly-newsletter-system-works/"]) {
    await page.goto(path);
    await expect(banner.getByRole("link", { name: resultsTitle })).toHaveAttribute("href", resultsUrl);
    const bannerBox = await banner.boundingBox();
    const headerBox = await page.locator(".gc-header").boundingBox();
    expect(bannerBox!.y).toBeLessThan(headerBox!.y);
  }
  await banner.getByRole("button", { name: "Dismiss announcement" }).click();
  await page.goto("/blog/");
  await expect(page.locator(".survey-banner")).toBeHidden();
});

test("the survey article keeps its navigation without a survey banner", async ({ page }) => {
  await page.goto(resultsUrl.slice(0, -1));
  await expect(page.locator(".gc-header")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(resultsTitle);
  await expect(page.locator(".survey-banner")).toHaveCount(0);
});

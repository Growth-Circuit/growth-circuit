import { expect, test } from "@playwright/test";

for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
  for (const [path, selector] of [
    ["/jobs", ".jobs-table tbody tr a"],
    ["/this-week", ".tw-event-time"],
  ]) {
    test(`${path} shows the first result without scrolling at ${viewport.width}px`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator(selector).first()).toBeInViewport({ ratio: 1 });
    });
  }
}

import { expect, test } from "@playwright/test";
import { surveyGroups } from "../../src/data/ai-survey";

test("the survey charts and quotes respond, and nothing overlaps on a phone", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/blog/how-ai-pilled-marketers-use-ai");
  await expect(page.locator(".water.in svg").first()).toBeAttached();

  const chart = page.locator("#chart-uses");
  await chart.getByRole("button", { name: surveyGroups.chat.short, exact: true }).click();
  const answer = chart.locator(".fan li button").first();
  await expect(answer).toContainText("50%");
  await answer.click();
  await expect(answer).toHaveAttribute("aria-pressed", "true");
  await expect(chart.locator(".say")).toContainText("8 of 16");

  // iPhones once drew these dots over the number and out of the box.
  for (const proof of await page.locator(".proof").all()) {
    const button = proof.getByRole("button");
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect
      .poll(() =>
        proof.evaluate((box) => {
          const label = box.querySelector("button")!.getBoundingClientRect();
          const dots = [...box.querySelectorAll(".dots i")].map((dot) => dot.getBoundingClientRect());
          const edge = box.getBoundingClientRect();
          return dots.every((dot) => dot.width > 0 && dot.top >= label.bottom - 1 && dot.bottom <= edge.bottom && dot.right <= edge.right);
        }),
      )
      .toBe(true);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  expect(errors).toEqual([]);
});

test("the contents follow along, and the charts connect to the river on a computer", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/blog/how-ai-pilled-marketers-use-ai");
  const guide = page.getByRole("navigation", { name: "In this post" });
  const toggle = guide.locator(".guide-toggle");
  await toggle.click();
  await guide.getByRole("link", { name: "Personal agents" }).click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(toggle).toHaveText("Personal agents");
  await expect(page.locator(".port")).toHaveCount(0);
  await guide.getByRole("link", { name: "Subscribe free" }).click();
  await expect(page.locator("#subscribe")).toBeInViewport();

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator("#pressure-is-up-and-so-is-optimism").scrollIntoViewIfNeeded();
  await expect(guide.getByRole("link", { name: "AI builders on teams" })).toBeInViewport();
  await expect(page.locator("#chart-agent .port")).toHaveCount(2);

  // Opening a table grows the page. The river has to move with it in the same frame, and the connectors stay put on the card.
  const places = () =>
    page.locator("#chart-agent").evaluate((figure) => [...figure.querySelectorAll(".port")].map((port) => Math.round(port.getBoundingClientRect().top - figure.getBoundingClientRect().top)));
  const before = await places();
  const drawn = await page.evaluate(async () => {
    document.querySelector<HTMLElement>("#chart-agent summary")!.click();
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    const bottoms = [...document.querySelectorAll(".water svg")].map((tile) => tile.getBoundingClientRect().bottom);
    return Math.abs(Math.max(...bottoms) - document.querySelector(".river-post")!.getBoundingClientRect().bottom);
  });
  expect(drawn).toBeLessThan(2);
  expect(await places()).toEqual(before);
});

test("the river stays still for people who ask for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/blog/how-ai-pilled-marketers-use-ai");
  await expect(page.locator(".water.in svg").first()).toBeAttached();
  expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
});

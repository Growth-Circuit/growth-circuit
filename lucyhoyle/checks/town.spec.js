import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveAccessibleName("Lucy Hoyle");
  await page.evaluate(() => document.fonts.ready);
});

test("each painted sign opens the right room and returns to the street", async ({ page }) => {
  for (const [id, heading] of Object.entries({
    library: "Writing", theatre: "Speaking", cafe: "Community", workshop: "Projects", about: "Hi, I’m Lucy!",
  })) {
    await page.locator(`#${id} .sign`).click();
    await expect(page.locator(".visitor")).toHaveClass(/walking/);
    await expect(page.getByRole("dialog", { name: heading })).toBeVisible();
    await expect(page.locator("article a").first()).toHaveAttribute("href", /^https:\/\//);
    await expect.poll(() => page.locator("article img").evaluateAll(imgs => imgs.every(img => img.naturalWidth > 0))).toBe(true);
    await page.getByRole("button", { name: "Back to the street" }).click();
    await expect(page.locator("main")).not.toHaveClass(/entering/);
  }
});

test("walk, enter a door, jump via the map, and return", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#walk").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.getByText("Back to the start")).toBeVisible();
  await expect(page.locator("#theatre .sign")).toBeInViewport({ ratio: .98 });
  await page.locator("#about .target").click();
  await expect(page.getByRole("dialog", { name: "Hi, I’m Lucy!" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#map").click();
  await page.locator("[data-room=cafe]").click();
  await expect(page.getByRole("dialog", { name: "Community" })).toBeVisible();
  await page.locator("#close").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("dialog", { name: "Writing" })).toBeVisible();
});

test("flag changes the town and language, and the preferences survive reload", async ({ page }) => {
  await page.locator("#flag").click();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.getByText("Bibliothèque")).toBeVisible();
  await expect.poll(() => page.locator(".horizon").evaluate(el => getComputedStyle(el, "::after").opacity)).toBe("1");
  await page.locator("#edit").click();
  await page.getByRole("radio", { name: "Vert" }).check();
  await page.getByRole("radio", { name: "Châtain" }).check();
  await page.getByRole("radio", { name: "Hâlée" }).check();
  await page.getByText("En route !").click();
  await expect(page.locator(".sprite .body")).toHaveAttribute("src", /^data:image/);
  await page.reload();
  await expect(page.locator("#code")).toHaveText("FR");
  await expect(page.locator(".sprite .body")).toHaveAttribute("src", /^data:image/);
  await page.locator("#language").click();
  await page.getByText("English").click();
  await expect(page.locator("#code")).toHaveText("EN");
  await page.locator("#edit").click();
  await expect(page.getByRole("radio", { name: "Green" })).toBeChecked();
  await page.getByRole("radio", { name: "Pink" }).check();
  await page.locator("#close").click();
  await page.locator("#edit").click();
  await expect(page.getByRole("radio", { name: "Green" })).toBeChecked();
});

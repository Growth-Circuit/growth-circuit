import { test, expect } from "@playwright/test";
import { loadContent } from "../content.js";

const { rooms } = loadContent("content");

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("h1")).toHaveAccessibleName("Lucy Hoyle");
  await page.evaluate(() => document.fonts.ready);
});

for (const [id, { title: heading, links }] of Object.entries(rooms)) {
  test(`${id} sign opens ${heading} and returns to the street`, async ({ page }) => {
    await page.locator(`#${id} .sign`).click();
    await expect(page.locator(".visitor")).toHaveClass(/walking/);
    await expect(page.locator(`#${id}.destination .sign`)).toBeInViewport();
    await expect(page.getByRole("dialog", { name: heading })).toBeVisible();
    expect(await page.locator("article > a").evaluateAll(nodes => nodes.map(a => a.getAttribute("href"))))
      .toEqual(links.map(link => link.path ?? link.url));
    await expect.poll(() => page.locator("article img").evaluateAll(imgs => imgs.every(img => img.naturalWidth > 0))).toBe(true);
    await page.getByRole("button", { name: "Back to the street" }).click();
    await expect(page.locator("main")).not.toHaveClass(/entering/);
    await expect(page.locator(".destination")).toHaveCount(0);
  });
}

test("walk, enter a door, jump via the map, and return", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Explore as Lucy" }).click();
  await page.locator("#walk").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await expect(page.getByText("Back to the start")).toBeVisible();
  await expect(page.locator("#theatre .sign")).toBeInViewport({ ratio: .98 });
  await page.locator("#about .target").click();
  await expect(page.getByRole("dialog", { name: rooms.about.title })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.locator("#map").click();
  await page.locator("[data-room=cafe]").click();
  await expect(page.getByRole("dialog", { name: rooms.cafe.title })).toBeVisible();
  await page.locator("#close").click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await page.keyboard.press("ArrowLeft");
  await expect(page.getByRole("dialog", { name: rooms.library.title })).toBeVisible();
});

test("preview the five looks, turn around and save a personalised visitor", async ({ page }) => {
  await page.getByRole("button", { name: "Create your avatar" }).click();
  const studio = page.locator(".studio");
  for (const [name, id] of Object.entries({Lucy: "lucy", Kai: "kai", Inès: "ines", Leo: "leo", Maya: "maya"})) {
    await page.getByRole("radio", { name, exact: true }).check();
    await expect(studio.locator(".front")).toHaveAttribute("src", `/art/${id}-front.webp`);
    await expect(studio.locator(".rear")).toHaveAttribute("src", `/art/${id}-back.webp`);
    await expect.poll(() => studio.locator("img").evaluateAll(imgs => imgs.every(img => img.naturalWidth > 0))).toBe(true);
  }
  const turn = page.getByRole("button", { name: "Turn around" });
  await turn.click();
  await expect(turn).toHaveAttribute("aria-pressed", "true");
  await expect(studio.locator(".rear")).toBeVisible();
  await page.getByRole("radio", { name: "Green" }).check();
  await expect(studio.locator(".rear")).toHaveAttribute("src", /^data:image/);
  const back = await studio.locator(".rear").getAttribute("src");
  await page.getByRole("button", { name: "Let’s explore" }).click();
  await expect(page.locator(".sprite .body")).toHaveAttribute("src", back);
  await page.reload();
  await expect(page.locator("#walk")).toBeVisible();
  await page.getByRole("button", { name: "Edit avatar" }).click();
  await expect(page.getByRole("radio", { name: "Maya" })).toBeChecked();
  await expect(page.getByRole("radio", { name: "Green" })).toBeChecked();
});

test("cancelling a random look still lets visitors start as Lucy", async ({ page }) => {
  await page.locator("#edit").click();
  await page.getByRole("button", { name: "Surprise me" }).click();
  await expect(page.getByRole("radio", { name: "Lucy" })).not.toBeChecked();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Explore as Lucy" }).click();
  await page.reload();
  await expect(page.locator("#lucy")).toBeHidden();
  await expect(page.locator(".sprite .body")).toHaveAttribute("src", "/art/lucy-back.webp");
});

test("old language preferences do not override English or affect avatar saves", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("lucyhoyle.language", "fr"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByText("Library")).toBeVisible();
  await expect(page.locator("#language, #flag, .flag, .pole")).toHaveCount(0);
  await page.locator("#edit").click();
  await page.getByRole("radio", { name: "Green" }).check();
  await page.getByRole("group", { name: "Hair" }).getByRole("radio", { name: "Brown" }).check();
  await page.getByRole("radio", { name: "Tan" }).check();
  await page.getByText("Let’s explore").click();
  await expect(page.locator(".sprite .body")).toHaveAttribute("src", /^data:image/);
  await page.reload();
  await expect(page.locator(".sprite .body")).toHaveAttribute("src", /^data:image/);
  await page.locator("#edit").click();
  await expect(page.getByRole("radio", { name: "Green" })).toBeChecked();
  await page.getByRole("radio", { name: "Pink" }).check();
  await page.locator("#close").click();
  await page.locator("#edit").click();
  await expect(page.getByRole("radio", { name: "Green" })).toBeChecked();
});

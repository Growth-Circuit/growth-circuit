import { test, expect } from "@playwright/test";
import { rooms } from "../content.js";

test("the town links directly to the agent profile", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "For agents" }).click();
  await expect(page).toHaveURL(/\/agents\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Lucy Hoyle");
  await page.getByRole("link", { name: "Town" }).click();
  await expect(page.getByRole("button", { name: "Create your avatar" })).toBeVisible();
});

test.describe("agent access", () => {
  test.use({ javaScriptEnabled: false });

  test("all topics and direct links are available without scripts or clicks inside the town", async ({ page }) => {
    await page.goto("/");
    for (const href of ["/agents/", "/llms.txt", "/profile.json"]) {
      await expect(page.locator(`link[rel=alternate][href="${href}"]`)).toHaveCount(1);
    }
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
    expect(schema.mainEntity).toMatchObject({ "@type": "Person", name: "Lucy Hoyle" });
    await page.getByRole("link", { name: /full profile without JavaScript/ }).click();
    await expect(page.locator("main h2")).toHaveText(["About", "Writing", "Speaking", "Community", "Projects"]);
    await expect(page.locator("script:not([type='application/ld+json'])")).toHaveCount(0);
    for (const { description, links } of Object.values(rooms)) {
      await expect(page.getByText(description)).toBeVisible();
      for (const { label, url } of links) {
        await expect(page.getByRole("link", { name: label, exact: true })).toHaveAttribute("href", url);
      }
    }
  });
});

test("Markdown and JSON provide the same profile and absolute links as the town", async ({ request }) => {
  const text = await request.get("/llms.txt");
  const data = await request.get("/profile.json");
  expect(text.headers()["content-type"]).toContain("text/plain");
  expect(data.headers()["content-type"]).toContain("application/json");
  const markdown = await text.text();
  const profile = await data.json();
  expect(markdown).toMatch(/^# Lucy Hoyle\n/);
  expect(profile).toMatchObject({ name: "Lucy Hoyle", language: "en", url: "https://lucyhoyle.com/" });
  expect(profile.sections).toHaveLength(Object.keys(rooms).length);
  for (const { description, links } of Object.values(rooms)) {
    expect(profile.sections).toContainEqual(expect.objectContaining({ description, links }));
    expect(markdown).toContain(description);
    for (const { label, url } of links) {
      expect(url).toMatch(/^https:\/\//);
      expect(markdown).toContain(`[${label}](${url})`);
    }
  }
});

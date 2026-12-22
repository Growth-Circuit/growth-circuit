import { expect, test } from "@playwright/test";

test("this-week uses the January intro while the 2027-01-04 issue is latest", async ({ page }) => {
  const response = await page.goto("/this-week/");
  expect(response?.ok()).toBe(true);

  await expect(page.locator("section.listing-hero .eyebrow")).toHaveText("Curated NYC marketing events");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("This week in NYC marketing.");
  const allFilter = page.getByRole("button", { name: /^All \(\d+\)$/ });
  const eventCount = (await allFilter.innerText()).match(/\d+/)?.[0];
  expect(eventCount).toBe("15");
  await expect(page.locator("section.listing-hero > p:not(.eyebrow)")).toHaveText(
    `NYC marketing events from now through January, curated by Nick Lafferty and Lucy Hoyle (${eventCount} events).`,
  );
  await expect(page.getByRole("link", { name: "Read the full January issue →" })).toHaveAttribute(
    "href",
    "/newsletter/2027-01-04",
  );
  await expect(page.getByRole("link", { name: "Read the full Monday, January 4, 2027 issue →" })).toHaveCount(0);
  await expect(page.getByText("From the January 4, 2027 issue of the Growth Circuit newsletter")).toHaveCount(0);

  const archive = await page.goto("/newsletter/2027-01-04/");
  expect(archive?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("NYC marketing events 1/4");
});

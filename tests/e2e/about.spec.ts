import { expect, test } from "@playwright/test";

const aboutDescription =
  "Growth Circuit is a global community of marketing engineers, started by Nick Lafferty (Profound) and Lucy Hoyle (Carta) as a place to gather talented builders in marketing and growth.";

test("about page, homepage footer link, and FAQ schema", async ({ page, request }) => {
  const response = await request.get("/about");
  expect(response.status()).toBe(200);

  await page.goto("/about");
  await expect(page).toHaveTitle("About Growth Circuit | Growth Circuit");
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", aboutDescription);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("About Growth Circuit");
  await expect(page.getByRole("navigation", { name: "Explore Growth Circuit" }).getByRole("link", { name: "About", exact: true })).toHaveAttribute("href", "/about");

  const visibleFaq = page.locator("[data-faq-item]");
  const visibleCount = await visibleFaq.count();
  const visibleQuestions = await visibleFaq.locator("strong").allTextContents();
  const scripts = await page.locator('script[type="application/ld+json"]').allTextContents();
  const blocks = scripts.map((script) => JSON.parse(script) as { "@type"?: string; mainEntity?: Array<{ name: string; acceptedAnswer?: { text: string } }>; description?: string });
  const faq = blocks.find((block) => block["@type"] === "FAQPage");
  const about = blocks.find((block) => block["@type"] === "AboutPage");

  expect(faq?.mainEntity).toHaveLength(visibleCount);
  expect(faq?.mainEntity?.map((item) => item.name)).toEqual(visibleQuestions);
  expect(about?.description).toBe(aboutDescription);
  expect(visibleCount).toBeGreaterThan(0);
  const newYork = faq?.mainEntity?.find((item) => item.name === "Do I have to live in New York?");
  expect(newYork?.acceptedAnswer?.text).toBe("No. The in-person events are in NYC, but Show & Tell is online.");
  await expect(page.getByText("global waitlist")).toHaveCount(0);

  const sidebar = page.getByRole("complementary", { name: "Article navigation and resources" });
  const toc = sidebar.getByRole("navigation", { name: "In this post" });
  await expect(toc.getByRole("link")).toHaveText([
    "What Growth Circuit Does",
    "Who Growth Circuit is for",
    "How to join",
    "FAQ",
  ]);
  const form = sidebar.getByRole("form", { name: "Subscribe to the NYC newsletter" });
  await expect(form).toHaveAttribute("action", "/api/newsletter");
  await expect(form.locator('input[name="email"]')).toHaveJSProperty("required", true);
  await expect(form.locator('input[name="linkedin"]')).toHaveJSProperty("required", true);
  await expect(form.getByText("We use your LinkedIn to tailor what we send you.")).toHaveCount(0);

  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(page.locator(".toc")).toHaveCSS("position", "static");
  await expect(page.locator(".sidebar-email-cta")).toHaveCSS("position", "sticky");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator(".sidebar-email-cta")).toHaveCSS("position", "static");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);

  await page.goto("/");
  await expect(page.locator(".foot").getByRole("link", { name: "About", exact: true })).toHaveAttribute("href", "/about");

  const index = await request.get("/sitemap-index.xml");
  expect(index.ok()).toBe(true);
  let combined = await index.text();
  const children = [...combined.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  for (const pathname of children) {
    const child = await request.get(pathname);
    expect(child.ok()).toBe(true);
    combined += await child.text();
  }
  expect(combined).toContain("https://growthcircuit.club/about");
});

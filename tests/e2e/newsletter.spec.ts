import { expect, test, type Locator } from "@playwright/test";

test("the newsletter archive lists published issues and signup", async ({ page }) => {
  const response = await page.goto("/newsletter/");

  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(/Newsletter/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Catch up on past editions of our newsletter");
  await expect(page.locator(".listing-hero > p:not(.eyebrow)")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Read the jobs newsletter →" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "The best jobs in growth and marketing – 11/3" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 1/4", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 12/14", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 12/7", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/30", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/21" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/13" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/8" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/2", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 10/25" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 10/18" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 10/11" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 10/5" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 9/28" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 9/21" })).toBeVisible();
  const issueLinks = page.getByRole("link", { name: /Read this issue/ });
  const issueHrefs = ["/newsletter/2027-01-04", "/newsletter/2026-12-14", "/newsletter/2026-12-07", "/newsletter/2026-11-30", "/newsletter/2026-11-21", "/newsletter/2026-11-13", "/newsletter/2026-11-08", "/jobs/2026-11-03", "/newsletter/2026-11-02", "/newsletter/2026-10-25", "/newsletter/2026-10-18", "/newsletter/2026-10-11", "/newsletter/2026-10-04", "/newsletter/2026-09-28", "/newsletter/2026-09-21"];
  await expect(issueLinks).toHaveCount(issueHrefs.length);
  for (const [index, href] of issueHrefs.entries()) {
    await expect(issueLinks.nth(index)).toHaveAttribute("href", href);
  }
  await expect(page.getByText("We haven’t published the first one here yet.")).toHaveCount(0);
  await expect(page.locator("#newsletter-hero .newsletter-form")).toBeVisible();
  await expect(page.getByRole("form", { name: "Subscribe to the NYC newsletter" })).toHaveCount(2);
  await expect(page.getByText("I want to receive emails from Growth Circuit")).toHaveCount(2);
});

test("published issues render and unpublished slugs stay unpublished", async ({ page }) => {
  const confirm = await page.goto("/newsletter/confirm");
  expect(confirm?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("One more step.");
  await expect(page.getByText("This link is incomplete.")).toBeVisible();

  const issue = await page.goto("/newsletter/2026-09-21/");
  expect(issue?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 9/21");
  await expect(page.getByRole("heading", { name: "Upcoming Growth Circuit Events" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Show & Tell" })).toHaveAttribute("href", "https://luma.com/8byybca1");
  await expect(page.getByText("From Nick and Lucy", { exact: true })).toBeVisible();

  const latest = await page.goto("/newsletter/2026-09-28/");
  expect(latest?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 9/28");
  await expect(page.getByRole("heading", { name: /Upcoming Growth Circuit Events/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cool NYC Events This Week" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Good Friends Run Club" })).toHaveAttribute(
    "href",
    "https://partiful.com/e/jYUQe3gneYdU6RlIpO0B",
  );
  await expect(page.locator(".newsletter-issue-body").getByRole("link", { name: "Nick Lafferty" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/nicklafferty/",
  );
  const heroSignup = page.locator(".listing-hero").getByRole("link", { name: "Get free NYC event picks →" });
  await expect(heroSignup).toBeVisible();
  await expect(heroSignup).toHaveAttribute("href", "#newsletter");
  await heroSignup.click();
  await expect(page).toHaveURL(/\/newsletter\/2026-09-28#newsletter$/);
  await expect(page.getByRole("form", { name: "Subscribe to the NYC newsletter" })).toHaveCount(1);
  await expect(page.getByRole("form", { name: "Subscribe to the NYC newsletter" })).toBeVisible();

  const current = await page.goto("/newsletter/2026-10-04/");
  expect(current?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 10/5");
  await expect(page.getByRole("heading", { name: /Upcoming Growth Circuit Events/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cool NYC Events This Week" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Good Friends Run Club" })).toHaveAttribute(
    "href",
    "https://luma.com/8r7ylple",
  );

  const newest = await page.goto("/newsletter/2026-10-11/");
  expect(newest?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 10/11");
  await expect(page.getByRole("heading", { name: /Upcoming Growth Circuit Events/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cool NYC Events This Week" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Good Friends Run Club" })).toHaveAttribute(
    "href",
    "https://luma.com/0lbo3x7f",
  );

  const latestIssue = await page.goto("/newsletter/2026-10-18/");
  expect(latestIssue?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 10/18");
  await expect(page.getByRole("heading", { name: /Upcoming Growth Circuit Events/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cool NYC Events This Week" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Good Friends Run Club" })).toHaveAttribute(
    "href",
    "https://luma.com/pa7cs7uv",
  );

  const oct25 = await page.goto("/newsletter/2026-10-25/");
  expect(oct25?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 10/25");
  await expect(page.getByRole("heading", { name: /Upcoming Growth Circuit Events/ })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Cool NYC Events This Week" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Growth Circuit Friendsgiving" })).toHaveAttribute(
    "href",
    "https://luma.com/0a9ihccs",
  );
  await expect(
    page.getByRole("link", { name: "Wine Tasting With Webflow & BX Studio | NYC Tech Marketers" }),
  ).toHaveAttribute("href", "https://luma.com/bx-shbl");

  const nov2 = await page.goto("/newsletter/2026-11-02/");
  expect(nov2?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 11/2");
  await expect(page.getByRole("heading", { name: "Upcoming Growth Circuit Events", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best thing I read this week", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Growth Circuit Friendsgiving" })).toHaveAttribute(
    "href",
    "https://luma.com/0a9ihccs",
  );
  await expect(page.getByRole("link", { name: "Behind the Brands: A Fireside Chat with Emma Grede" })).toHaveAttribute(
    "href",
    "https://luma.com/0xg3ugkh",
  );
  await expect(
    page.getByRole("link", { name: "Brainlabs x TikTok: What's Next for Creators & Brands" }),
  ).toHaveAttribute("href", "https://luma.com/jky6ghuj");
  await expect(page.locator(".newsletter-issue-body")).toContainText("5:30–8:30pm");
  await expect(page.locator(".newsletter-issue-body")).toContainText("2–5pm —");
  const hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
  expect(hrefs.join("\n")).not.toMatch(/chat\.whatsapp\.com|wa\.me|loops\.so|app\.loops/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/draft/i);
  const growthCircuitLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Growth Circuit", exact: true });
  await expect(growthCircuitLinks).toHaveCount(2);
  await expect(growthCircuitLinks.nth(0)).toHaveAttribute("href", "https://growthcircuit.club/");
  await expect(growthCircuitLinks.nth(1)).toHaveAttribute("href", "https://growthcircuit.club/");

  const nov8 = await page.goto("/newsletter/2026-11-08/");
  expect(nov8?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 11/8");
  await expect(page.getByRole("heading", { name: "Upcoming Growth Circuit Events (our community for marketing engineers)", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best thing I read this week", exact: true })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: "Show & Tell" })).toHaveAttribute("href", "https://luma.com/p3it0t90");
  await expect(page.getByRole("link", { name: "Growth Circuit Friendsgiving" })).toHaveAttribute(
    "href",
    "https://luma.com/0a9ihccs",
  );
  await expect(page.getByRole("link", { name: "Good Friends Run Club" })).toHaveAttribute(
    "href",
    "https://luma.com/9cfnuojc",
  );
  await expect(page.getByRole("link", { name: "My best advice for sponsoring B2B creators" })).toHaveAttribute(
    "href",
    "https://newsletter.mkt1.co/p/b2b-creator-marketing",
  );
  await expect(page.locator(".newsletter-issue-body")).toContainText("12:30–1pm ET —");
  await expect(page.locator(".newsletter-issue-body")).toContainText("Park Slope - come hang w/ me and Lucy!");
  const nov8Hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
  expect(nov8Hrefs.join("\n")).not.toMatch(/chat\.whatsapp\.com|wa\.me|loops\.so|app\.loops/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/draft/i);
  const nov8GrowthCircuitLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Growth Circuit", exact: true });
  await expect(nov8GrowthCircuitLinks).toHaveCount(2);
  await expect(nov8GrowthCircuitLinks.nth(0)).toHaveAttribute("href", "https://growthcircuit.club/");
  await expect(nov8GrowthCircuitLinks.nth(1)).toHaveAttribute("href", "https://growthcircuit.club/");

  const nov13 = await page.goto("/newsletter/2026-11-13/");
  expect(nov13?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 11/13");
  await expect(page.getByRole("heading", { name: "Upcoming Growth Circuit Events (our community for marketing engineers)", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best thing I read this week", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Growth Circuit Friendsgiving" })).toHaveAttribute(
    "href",
    "https://luma.com/0a9ihccs",
  );
  await expect(page.getByRole("link", { name: "FDME Happy Hour with Profound & Sequoia" })).toHaveAttribute(
    "href",
    "https://luma.com/6utau7za",
  );
  await expect(page.getByRole("link", { name: "Eight Sleep and Air Present: 887" })).toHaveAttribute(
    "href",
    "https://luma.com/887",
  );
  await expect(page.getByRole("link", { name: "Welcome to the B2A Economy" })).toHaveAttribute(
    "href",
    "https://www.a16z.news/p/welcome-to-the-b2a-economy",
  );
  await expect(page.locator(".newsletter-issue-body")).toContainText("2-5pm -");
  await expect(page.locator(".newsletter-issue-body")).toContainText("Park Slope - come hang w/ me and Lucy, waitlist is open");
  const nov13Hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
  expect(nov13Hrefs.join("\n")).not.toMatch(/chat\.whatsapp\.com|wa\.me|loops\.so|app\.loops/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/draft/i);
  const nov13GrowthCircuitLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Growth Circuit", exact: true });
  await expect(nov13GrowthCircuitLinks).toHaveCount(2);
  await expect(nov13GrowthCircuitLinks.nth(0)).toHaveAttribute("href", "https://growthcircuit.club/");
  await expect(nov13GrowthCircuitLinks.nth(1)).toHaveAttribute("href", "https://growthcircuit.club/");

  const nov21 = await page.goto("/newsletter/2026-11-21/");
  expect(nov21?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 11/21");
  await expect(page.getByText("Bonus: Do my survey and get $100 :)", { exact: true })).toBeVisible();
  await expect(page.getByText("From Nick and Lucy", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best thing I read this week", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "AI at work survey" })).toHaveAttribute(
    "href",
    "https://tally.so/r/e5rbyx?source=newsletter",
  );
  await expect(page.getByRole("link", { name: "Agentic Design NYC Happy Hour" })).toHaveAttribute(
    "href",
    "https://luma.com/5nrivk9w",
  );
  await expect(page.getByRole("link", { name: "Post-Thanksgiving Run Club Special (Central Park Edition)" })).toHaveAttribute(
    "href",
    "https://luma.com/584nqg6c",
  );
  await expect(page.getByRole("link", { name: "A New Shape for Work" })).toHaveAttribute(
    "href",
    "https://www.notion.com/a-new-shape-for-work",
  );
  await expect(page.locator(".newsletter-issue-body")).toContainText("7-9pm -");
  await expect(page.locator(".newsletter-issue-body")).toContainText("Profound(not me)");
  const nov21Hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
  expect(nov21Hrefs.join("\n")).not.toMatch(/chat\.whatsapp\.com|wa\.me|loops\.so|app\.loops/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/draft/i);
  const nov21GrowthCircuitLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Growth Circuit", exact: true });
  await expect(nov21GrowthCircuitLinks).toHaveCount(1);
  await expect(nov21GrowthCircuitLinks).toHaveAttribute("href", "https://growthcircuit.club/");
  const nov21LucyLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Lucy", exact: true });
  await expect(nov21LucyLinks).toHaveCount(2);
  await expect(nov21LucyLinks.nth(0)).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");
  await expect(nov21LucyLinks.nth(1)).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");

  const nov30 = await page.goto("/newsletter/2026-11-30/");
  expect(nov30?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 11/30");
  await expect(page.getByText("My webinars this week + our Marketing Engineer Meetup 12/9", { exact: true })).toBeVisible();
  await expect(page.getByText("From Nick and Lucy", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best thing I read this week", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "AI at work survey" })).toHaveAttribute(
    "href",
    "https://tally.so/r/e5rbyx?source=newsletter",
  );
  await expect(page.getByRole("link", { name: "Marketing Engineer Meetup NYC", exact: true })).toHaveAttribute(
    "href",
    "https://luma.com/rt58bcqc",
  );
  await expect(page.locator(".newsletter-issue-body")).toContainText("3-6pm -");
  await expect(page.locator(".newsletter-issue-body")).toContainText("Profound(not me)");
  const nov30Hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
  expect(nov30Hrefs.join("\n")).not.toMatch(/chat\.whatsapp\.com|wa\.me|loops\.so|app\.loops/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/draft/i);
  const nov30GrowthCircuitLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Growth Circuit", exact: true });
  await expect(nov30GrowthCircuitLinks).toHaveCount(1);
  await expect(nov30GrowthCircuitLinks).toHaveAttribute("href", "https://growthcircuit.club/");
  const nov30LucyLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Lucy", exact: true });
  await expect(nov30LucyLinks).toHaveCount(3);
  await expect(nov30LucyLinks.nth(0)).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");
  await expect(nov30LucyLinks.nth(1)).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");
  await expect(nov30LucyLinks.nth(2)).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");

  const dec7 = await page.goto("/newsletter/2026-12-07/");
  expect(dec7?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 12/7");
  await expect(page.getByText("Profound's Marketing Engineer Meetup on Wednesday", { exact: true })).toBeVisible();
  await expect(page.getByText("From Nick and Lucy", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best thing I watched this week", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "AI at work survey" })).toHaveAttribute(
    "href",
    "https://tally.so/r/e5rbyx?source=newsletter",
  );
  const dec7MeetupLinks = page.getByRole("link", { name: "Marketing Engineer Meetup NYC (Holiday Edition)", exact: true });
  await expect(dec7MeetupLinks).toHaveCount(2);
  await expect(dec7MeetupLinks.nth(0)).toHaveAttribute("href", "https://luma.com/rt58bcqc");
  await expect(dec7MeetupLinks.nth(1)).toHaveAttribute("href", "https://luma.com/rt58bcqc");
  await expect(page.locator(".newsletter-issue-body")).toContainText("6-8:45pm -");
  await expect(page.locator(".newsletter-issue-body")).toContainText("Profound(not me)");
  const dec7Hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
  expect(dec7Hrefs.join("\n")).not.toMatch(/chat\.whatsapp\.com|wa\.me|loops\.so|app\.loops/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/draft/i);
  const dec7GrowthCircuitLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Growth Circuit", exact: true });
  await expect(dec7GrowthCircuitLinks).toHaveCount(1);
  await expect(dec7GrowthCircuitLinks).toHaveAttribute("href", "https://growthcircuit.club/");
  const dec7LucyLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Lucy", exact: true });
  await expect(dec7LucyLinks).toHaveCount(3);
  await expect(dec7LucyLinks.nth(0)).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");
  await expect(dec7LucyLinks.nth(1)).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");
  await expect(dec7LucyLinks.nth(2)).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");

  const dec14 = await page.goto("/newsletter/2026-12-14/");
  expect(dec14?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 12/14");
  await expect(page.getByText("The a16z Growth Engineer Fellowship is open (apps close Jan 15)", { exact: true })).toBeVisible();
  await expect(page.getByText("From Nick and Lucy", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best thing I read this week", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "a16z Growth Engineer Fellowship" })).toHaveAttribute(
    "href",
    "https://build.a16z.com/fellowships/growth-engineer",
  );
  await expect(page.getByRole("link", { name: "HeyGen Workshop: New York", exact: true })).toHaveAttribute(
    "href",
    "https://luma.com/heygen-hvl4",
  );
  await expect(page.getByRole("link", { name: "How to build a brand when your product is “invisible”", exact: true })).toHaveAttribute(
    "href",
    "https://newsletter.mkt1.co/p/invisible-products-part-1",
  );
  await expect(page.locator(".newsletter-issue-body")).toContainText("6-9pm -");
  await expect(page.locator(".newsletter-issue-body")).toContainText("make your own AI video twin");
  const dec14Hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
  expect(dec14Hrefs.join("\n")).not.toMatch(/chat\.whatsapp\.com|wa\.me|loops\.so|app\.loops/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/draft/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/event picks/i);
  const dec14GrowthCircuitLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Growth Circuit", exact: true });
  await expect(dec14GrowthCircuitLinks).toHaveCount(1);
  await expect(dec14GrowthCircuitLinks).toHaveAttribute("href", "https://growthcircuit.club/");
  const dec14LucyLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Lucy", exact: true });
  await expect(dec14LucyLinks).toHaveCount(1);
  await expect(dec14LucyLinks).toHaveAttribute("href", "https://www.linkedin.com/in/lucyjanehoyle");

  const jan4 = await page.goto("/newsletter/2027-01-04/");
  expect(jan4?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("NYC marketing events 1/4");
  await expect(page.getByText("January NYC marketing events, plus the best thing I wrote this week", { exact: true })).toBeVisible();
  await expect(page.getByText("From Nick and Lucy", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC Events This Week", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Coming up", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Best thing I wrote this week", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Deepline Deepdives: GTM + AI Office Hours", exact: true }).first()).toHaveAttribute(
    "href",
    "https://luma.com/kq6c0rqw",
  );
  await expect(page.getByRole("link", { name: "New York: Marketing Engineering Breakfast", exact: true })).toHaveAttribute(
    "href",
    "https://luma.com/efax88u7",
  );
  await expect(page.getByRole("link", { name: "I tested four decision models on my own CRM. My questions were the problem.", exact: true })).toHaveAttribute(
    "href",
    "https://growthcircuit.club/blog/decision-model-evals-with-jev/",
  );
  await expect(page.locator(".newsletter-issue-body")).toContainText("12-12:45pm -");
  await expect(page.locator(".newsletter-issue-body")).toContainText("Starfish x Profound on accurate AI visibility");
  const jan4Hrefs = await page.locator("a").evaluateAll((links) => links.map((link) => link.getAttribute("href") || ""));
  expect(jan4Hrefs.join("\n")).not.toMatch(/chat\.whatsapp\.com|wa\.me|loops\.so|app\.loops/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/draft/i);
  await expect(page.locator(".newsletter-issue-body")).not.toContainText(/event picks/i);
  const jan4GrowthCircuitLinks = page.locator(".newsletter-issue-body").getByRole("link", { name: "Growth Circuit", exact: true });
  await expect(jan4GrowthCircuitLinks).toHaveCount(1);
  await expect(jan4GrowthCircuitLinks).toHaveAttribute("href", "https://growthcircuit.club/");
  await expect(page.locator(".newsletter-issue-body").getByRole("link", { name: "Lucy", exact: true })).toHaveCount(0);

  const missing = await page.goto("/newsletter/2099-01-01/");
  expect(missing?.status()).toBe(404);
});

test("newsletter filters are shareable links and keep every issue without JavaScript", async ({ page, browser }) => {
  await page.goto("/newsletter/");
  const filter = page.getByRole("navigation", { name: "Filter issues" });
  await expect(filter.getByRole("link", { name: "All", exact: true })).toHaveAttribute("href", "/newsletter");
  await expect(filter.getByRole("link", { name: "Events", exact: true })).toHaveAttribute("href", "/newsletter?type=events");
  await expect(filter.getByRole("link", { name: "Jobs", exact: true })).toHaveAttribute("href", "/newsletter?type=jobs");
  await expect(filter.getByRole("link", { name: "All", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".newsletter-issue-card--jobs")).toHaveCSS("background-color", "rgb(246, 236, 205)");
  await expect(page.locator(".newsletter-issue-card--events").first()).toHaveCSS("background-color", "rgb(239, 232, 247)");
  await expect(page.locator(".newsletter-issue-card--jobs .newsletter-issue-type")).toHaveText("Jobs");
  await expect(page.locator(".newsletter-issue-card--events .newsletter-issue-type").first()).toHaveText("Events");

  const signup = page.locator("#newsletter");
  const archiveHeadingInset = () => page.locator(".newsletter-archive-hero h1").evaluate((heading) =>
    Math.abs(heading.getBoundingClientRect().left - heading.parentElement!.getBoundingClientRect().left)
  );
  await expect(page.locator(".newsletter-archive-hero .eyebrow")).toHaveCount(0);
  const eyebrowLinesUp = (root: Locator) => root.evaluate((el: HTMLElement) => {
    const textLeft = (node: Element) => {
      const text = [...node.childNodes].find((child) => child.nodeType === Node.TEXT_NODE) as Text | undefined;
      if (!text) return 0;
      const range = document.createRange();
      range.setStart(text, 0);
      range.setEnd(text, 1);
      return range.getBoundingClientRect().left;
    };
    const eyebrow = el.querySelector(".eyebrow");
    const heading = el.querySelector("h1, h2");
    if (!eyebrow || !heading) return 99;
    return Math.abs(textLeft(eyebrow) - textLeft(heading));
  });
  const cardInset = async (width: number) => {
    await page.setViewportSize({ width, height: 812 });
    for (const selector of [".newsletter-issue-card--jobs", ".newsletter-issue-card--events"]) {
      const pad = await page.locator(selector).first().evaluate((el) => {
        const style = getComputedStyle(el);
        return { top: style.paddingTop, right: style.paddingRight, left: style.paddingLeft };
      });
      expect(pad.left, `${selector} at ${width}`).toBe(pad.top);
      expect(pad.right, `${selector} at ${width}`).toBe(pad.top);
      expect(parseFloat(pad.left), `${selector} at ${width}`).toBeGreaterThan(0);
    }
  };
  await cardInset(375);
  expect(await archiveHeadingInset()).toBeLessThan(1);
  expect(await eyebrowLinesUp(signup)).toBeLessThan(1);
  await cardInset(1280);
  expect(await archiveHeadingInset()).toBeLessThan(1);
  expect(await eyebrowLinesUp(signup)).toBeLessThan(1);
  await expect(signup.locator(".eyebrow")).toHaveText("The best of growth and marketing");
  await expect(signup.locator("#newsletter-title")).toHaveText("Stay in the circuit");
  await expect(signup.locator("[data-copy-all]").nth(2)).toHaveText(
    "Events worth showing up to and jobs worth applying for, delivered to your inbox.",
  );
  await expect(signup.getByRole("button", { name: "Subscribe to Growth Circuit" })).toBeVisible();
  await expect(signup.locator(".newsletter-note")).toHaveCount(0);
  await expect(signup.locator(".newsletter-consent span")).toHaveText("I want to receive emails from Growth Circuit");

  await filter.getByRole("link", { name: "Jobs", exact: true }).click();
  await expect(page).toHaveURL(/\/newsletter\/?\?type=jobs$/);
  await expect(filter.getByRole("link", { name: "Jobs", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "The best jobs in growth and marketing – 11/3" })).toBeVisible();
  await expect(page.getByRole("heading", { name: /NYC marketing events/ })).toHaveCount(0);
  await expect(signup.locator(".eyebrow")).toHaveText("Find your next role today");
  await expect(signup.locator("#newsletter-title")).toHaveText("Let the hottest jobs come to you");
  await expect(signup.getByRole("button", { name: "Subscribe to Growth Circuit" })).toBeVisible();
  await expect(signup.getByText("Caught the builder bug? Turn it into a career at one of the leading tech companies.", { exact: true })).toBeVisible();
  await expect(signup.locator(".newsletter-note")).toHaveCount(0);
  await expect(signup.locator(".newsletter-consent span")).toHaveText("I want to receive emails from Growth Circuit");

  await page.goto("/newsletter?type=events");
  await expect(page.getByRole("heading", { name: "NYC marketing events 1/4", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 12/14", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 12/7", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/30", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/21" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/13" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/8" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/2", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "The best jobs in growth and marketing – 11/3" })).toHaveCount(0);
  await expect(filter.getByRole("link", { name: "Events", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(signup.locator("#newsletter-title")).toHaveText("Find the best NYC events for marketers");
  await expect(signup.getByRole("button", { name: "Subscribe to Growth Circuit" })).toBeVisible();
  await expect(signup.getByText("Public talks, demos, meetups, and Growth Circuit gatherings.")).toBeVisible();
  await expect(signup.locator(".newsletter-note")).toHaveCount(0);
  await expect(signup.locator(".newsletter-consent span")).toHaveText("I want to receive emails from Growth Circuit");

  await page.goto("/newsletter?type=nope");
  await expect(page.getByRole("heading", { name: "The best jobs in growth and marketing – 11/3" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 1/4", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 12/14", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 12/7", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/30", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/21" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/13" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/8" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "NYC marketing events 11/2", exact: true })).toBeVisible();
  await expect(filter.getByRole("link", { name: "All", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(signup.locator("#newsletter-title")).toHaveText("Stay in the circuit");

  const context = await browser.newContext({ javaScriptEnabled: false });
  const plain = await context.newPage();
  await plain.goto("/newsletter?type=jobs");
  await expect(plain.getByRole("heading", { name: "The best jobs in growth and marketing – 11/3" })).toBeVisible();
  await expect(plain.getByRole("heading", { name: "NYC marketing events 1/4", exact: true })).toBeVisible();
  await expect(plain.getByRole("heading", { name: "NYC marketing events 12/14", exact: true })).toBeVisible();
  await expect(plain.getByRole("heading", { name: "NYC marketing events 12/7", exact: true })).toBeVisible();
  await expect(plain.getByRole("heading", { name: "NYC marketing events 11/30", exact: true })).toBeVisible();
  await expect(plain.getByRole("heading", { name: "NYC marketing events 11/21" })).toBeVisible();
  await expect(plain.getByRole("heading", { name: "NYC marketing events 11/13" })).toBeVisible();
  await expect(plain.getByRole("heading", { name: "NYC marketing events 11/8" })).toBeVisible();
  await expect(plain.getByRole("heading", { name: "NYC marketing events 11/2", exact: true })).toBeVisible();
  await expect(plain.getByRole("navigation", { name: "Filter issues" }).getByRole("link", { name: "All", exact: true })).toHaveAttribute(
    "aria-current",
    "page",
  );
  await expect(plain.locator("#newsletter .eyebrow")).toHaveText("The best of growth and marketing");
  await expect(plain.locator("#newsletter-title")).toHaveText("Stay in the circuit");
  await expect(plain.getByRole("button", { name: "Subscribe to Growth Circuit" })).toHaveCount(2);
  await expect(plain.locator(".newsletter-consent span")).toHaveText([
    "I want to receive emails from Growth Circuit",
    "I want to receive emails from Growth Circuit",
  ]);
  await context.close();
});

for (const width of [1440, 390]) {
  test(`hero signup keeps consent and supports retry at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    let submissions = 0;
    await page.route("**/api/newsletter", async (route) => {
      submissions += 1;
      expect(route.request().postDataJSON()).toEqual({ email: "reader@example.com", linkedin: "https://www.linkedin.com/in/reader", referralSource: "Friend", consent: true, website: "" });
      await route.fulfill({
        status: submissions === 1 ? 503 : 200,
        contentType: "application/json",
        body: JSON.stringify(submissions === 1 ? { error: "Please try again shortly." } : { ok: true }),
      });
    });
    await page.goto("/");
    const form = page.locator("#hero-newsletter .newsletter-form");
    await expect(form.getByRole("checkbox")).toBeChecked();
    await form.getByRole("checkbox").uncheck();
    await form.getByLabel("Email address", { exact: true }).fill("reader@example.com");
    await form.getByLabel("LinkedIn profile", { exact: true }).fill("https://www.linkedin.com/in/reader");
    await form.getByLabel("How did you hear about Growth Circuit?").fill("Friend");
    await form.getByRole("button", { name: "Subscribe to Growth Circuit" }).click();
    expect(submissions).toBe(0);
    await form.getByRole("checkbox").check();
    await form.getByRole("button", { name: "Subscribe to Growth Circuit" }).click();
    await expect(form.getByRole("status")).toHaveText("Please try again shortly.");
    await form.getByRole("button", { name: "Subscribe to Growth Circuit" }).click();
    await expect(form.getByRole("status")).toContainText("Check your inbox to confirm.");
    expect(submissions).toBe(2);
    await expect(form.getByLabel("Email address", { exact: true })).toBeEmpty();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

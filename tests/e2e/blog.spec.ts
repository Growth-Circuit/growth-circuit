import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { parseFrontmatter } from "@astrojs/internal-helpers/frontmatter";
import { surveyCharts } from "../../src/data/ai-survey";

const postPath = "/blog/how-we-run-growth-circuit-with-grok-bot";
const title = "How We Run Growth Circuit With Grok Bot";

/** `article:modified_time` and the visible Updated line both come from frontmatter `updatedDate`. */
function blogPostUpdatedDate(slug: string) {
  const source = readFileSync(new URL(`../../src/content/blog/${slug}.md`, import.meta.url), "utf8");
  const { frontmatter } = parseFrontmatter(source);
  const value = frontmatter.updatedDate;
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString().slice(0, 10);
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  throw new Error(`Blog post "${slug}" is missing a YYYY-MM-DD updatedDate.`);
}

function formatBlogDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(Date.UTC(year, month - 1, day));
}

test("the sidebar email CTA stays visible through the article on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/blog/show-and-tell-proactive-agents/");
  const cta = page.locator(".sidebar-email-cta");
  const initial = await cta.boundingBox();
  expect(initial).not.toBeNull();

  for (const offset of [200, 1000, 2500]) {
    await page.evaluate((y) => window.scrollTo(0, y), initial!.y + offset);
    await expect.poll(async () => (await cta.boundingBox())?.y).toBe(100);
    await expect(cta.getByRole("button", { name: "Subscribe to Growth Circuit" })).toBeInViewport();
  }

  await page.locator(".blog-post-body").evaluate((body) => {
    window.scrollTo(0, body.getBoundingClientRect().bottom + window.scrollY - window.innerHeight);
  });
  await expect(cta.getByRole("button", { name: "Subscribe to Growth Circuit" })).toBeInViewport();
  await expect(cta.getByText("We use your LinkedIn to tailor what we send you.")).toHaveCount(0);
  await expect(cta.locator('input[name="email"]')).toHaveJSProperty("required", true);
  await expect(cta.locator('input[name="linkedin"]')).toHaveJSProperty("required", true);
  await expect(cta.locator('input[name="linkedin"]')).not.toHaveAttribute("aria-describedby");
});

test("the opening paragraph starts below the hero on every blog post", async ({ page }) => {
  const posts = [
    "/blog/decision-model-evals-with-jev/",
    "/blog/how-our-weekly-newsletter-system-works/",
    "/blog/show-and-tell-job-roundups-visitor-outreach-ai-editing/",
    "/blog/show-and-tell-proactive-agents/",
    "/blog/how-we-run-growth-circuit-with-grok-bot/",
  ];

  for (const path of posts) {
    for (const viewport of [
      { width: 1280, height: 900 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      await page.goto(path);
      const result = await page.evaluate(() => {
        const hero = document.querySelector(".blog-post-header");
        const paragraph = document.querySelector(".blog-post-body > p");
        const toc = document.querySelector(".toc");
        const cta = document.querySelector(".sidebar-email-cta");
        if (!(hero instanceof HTMLElement) || !(paragraph instanceof HTMLElement) || !(cta instanceof HTMLElement)) {
          return { ok: false, reason: "missing hero, opening paragraph, or email signup" };
        }
        const top = paragraph.getBoundingClientRect().top + window.scrollY;
        window.scrollTo(0, Math.max(0, top - 80));
        const heroBox = hero.getBoundingClientRect();
        const textBox = paragraph.getBoundingClientRect();
        const clip = getComputedStyle(hero).clipPath;
        const parts = clip.startsWith("inset(") ? clip.slice(6, -1).trim().split(/\s+/) : [];
        const bottom = parts.length === 1 || parts.length === 2 ? parts[0] : parts[2];
        const inset = Number.parseFloat(bottom ?? "0");
        const heroVisualBottom = heroBox.bottom - (Number.isFinite(inset) ? inset : 0);
        const x = textBox.left + Math.min(16, Math.max(1, textBox.width / 2));
        const y = Math.min(textBox.bottom - 1, textBox.top + 6);
        const hit = document.elementFromPoint(x, y);
        const hitOk = Boolean(hit && (hit === paragraph || paragraph.contains(hit)));
        return {
          ok: textBox.top + 0.5 >= heroVisualBottom && hitOk,
          textTop: textBox.top,
          heroVisualBottom,
          hitOk,
          tocPosition: toc ? getComputedStyle(toc).position : "missing",
          ctaPosition: getComputedStyle(cta).position,
        };
      });

      expect(result.ok, `${path} at ${viewport.width}px: ${JSON.stringify(result)}`).toBe(true);
      expect(result.tocPosition).toBe("static");
      expect(result.ctaPosition).toBe(viewport.width > 900 ? "sticky" : "static");
    }
  }
});

test("the sidebar email CTA stays in normal flow on mobile", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/blog/show-and-tell-proactive-agents/");
  await expect(page.locator(".sidebar-email-cta")).toHaveCSS("position", "static");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("mobile collapses TOC and people quoted into compact toggles and puts the email CTA below the article", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/blog/show-and-tell-proactive-agents/");

  const tocToggle = page.locator(".toc-mobile-toggle");
  const membersToggle = page.locator(".sidebar-members-toggle");
  const tocList = page.locator("#toc-list");
  const membersList = page.locator("#post-members-list");

  await expect(tocToggle).toBeVisible();
  await expect(tocToggle).toHaveAttribute("aria-expanded", "false");
  await expect(tocList).toBeHidden();

  await expect(membersToggle).toBeVisible();
  await expect(membersToggle).toHaveAttribute("aria-expanded", "false");
  await expect(membersList).toBeHidden();
  await expect(membersToggle.locator(".sidebar-avatar-chip")).toHaveCount(8);

  const [bodyBox, ctaBox] = await Promise.all([
    page.locator(".blog-post-body").boundingBox(),
    page.locator(".sidebar-email-cta").boundingBox(),
  ]);
  expect(bodyBox).not.toBeNull();
  expect(ctaBox).not.toBeNull();
  expect(ctaBox!.y).toBeGreaterThanOrEqual(bodyBox!.y + bodyBox!.height - 1);

  await tocToggle.click();
  await expect(tocToggle).toHaveAttribute("aria-expanded", "true");
  await expect(tocList).toBeVisible();

  await membersToggle.click();
  await expect(membersToggle).toHaveAttribute("aria-expanded", "true");
  await expect(membersList).toBeVisible();
  await expect(membersList.locator(".blog-author")).toHaveCount(9);

  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test("the blog features the newest post when it is marked featured", async ({ page }) => {
  const response = await page.goto("/blog");

  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(/Blog \| Growth Circuit/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    /Writing about how Growth Circuit runs/,
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://growthcircuit.club/blog");
  await expect(page.locator('link[rel="alternate"]')).toHaveAttribute("href", /\/blog\/rss\.xml$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Community notes.");
  await expect(page.locator(".gc-nav").getByRole("link", { name: "Blog", exact: true })).toHaveAttribute("href", "/blog");

  const aiSurveyTitle = "How AI is splitting marketers into builders and tastemakers";
  const featured = page.getByRole("region", { name: "Featured post" });
  await expect(featured).toBeVisible();
  await expect(featured.getByRole("heading", { name: aiSurveyTitle })).toBeVisible();
  await expect(featured.getByText("Featured · December 14, 2026")).toBeVisible();
  await expect(featured.getByRole("link", { name: new RegExp(aiSurveyTitle) })).toHaveAttribute(
    "href",
    "/blog/how-ai-pilled-marketers-use-ai",
  );

  await expect(featured.locator(".research-cover")).toHaveCount(0);
  await expect(featured.locator("h2 + p")).toContainText(
    "I asked 40 of the most AI-pilled marketers I know what they do all day.",
  );
  const featuredHeadlineSize = await featured
    .locator("h2")
    .evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
  const listedHeadlineSize = await page
    .getByRole("region", { name: "All posts" })
    .locator(".blog-index-card h2")
    .first()
    .evaluate((el) => Number.parseFloat(getComputedStyle(el).fontSize));
  expect(featuredHeadlineSize).toBeGreaterThan(listedHeadlineSize);

  // Other posts stay in the list, newest first, without repeating the featured post
  const listed = page.getByRole("region", { name: "All posts" });
  await expect(listed).toBeVisible();
  await expect(page.getByText("No posts yet.")).toHaveCount(0);
  await expect(listed.getByRole("heading", { name: aiSurveyTitle })).toHaveCount(0);

  const workshopsTitle = "AI marketing workshops and demo nights in NYC";
  const calendarsTitle = "The best NYC AI and marketing event calendars (and how we filter them)";
  const evalsTitle = "I tested 4 AI decision models on 13,000 LinkedIn contacts. The $0 one was just as good.";
  const newsletterTitle = "How we use Jev to quickly source events for our NYC marketing events newsletter";
  const latestShowAndTellTitle = "Show & Tell: LinkedIn Job Roundups, Website Visitor Outreach and an AI Content Editor";
  const showAndTellTitle = "Show & Tell: Proactive Agents, Jev and Agent Marketing";
  const grokBotTitle = "How We Run Growth Circuit With Grok Bot";

  await expect(listed.getByRole("heading", { name: workshopsTitle })).toBeVisible();
  await expect(listed.getByRole("heading", { name: calendarsTitle })).toBeVisible();
  await expect(listed.getByRole("heading", { name: evalsTitle })).toBeVisible();
  await expect(listed.getByRole("heading", { name: newsletterTitle })).toBeVisible();
  await expect(listed.getByRole("heading", { name: latestShowAndTellTitle })).toBeVisible();
  await expect(listed.getByRole("heading", { name: showAndTellTitle })).toBeVisible();
  await expect(listed.getByRole("heading", { name: grokBotTitle })).toBeVisible();

  // Newest remaining first: Dec 22 guides, Dec 16 evals post, Dec 14 newsletter post, Nov 13 recap, Oct 25 Show & Tell, Oct 7 Grok Bot post
  const cards = listed.locator(".blog-index-card");
  await expect(cards).toHaveCount(7);
  await expect(cards.first().getByRole("heading")).toHaveText(workshopsTitle);
  await expect(cards.nth(1).getByRole("heading")).toHaveText(calendarsTitle);
  await expect(cards.nth(2).getByRole("heading")).toHaveText(evalsTitle);
  await expect(cards.nth(3).getByRole("heading")).toHaveText(newsletterTitle);
  await expect(cards.nth(4).getByRole("heading")).toHaveText(latestShowAndTellTitle);
  await expect(cards.nth(5).getByRole("heading")).toHaveText(showAndTellTitle);
  await expect(cards.nth(6).getByRole("heading")).toHaveText(grokBotTitle);

  await expect(listed.getByRole("link", { name: new RegExp(evalsTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")) })).toHaveAttribute(
    "href",
    "/blog/decision-model-evals-with-jev",
  );
  await expect(listed.getByRole("link", { name: new RegExp(newsletterTitle) })).toHaveAttribute(
    "href",
    "/blog/how-our-weekly-newsletter-system-works",
  );
  await expect(listed.getByRole("link", { name: new RegExp(latestShowAndTellTitle) })).toHaveAttribute(
    "href",
    "/blog/show-and-tell-job-roundups-visitor-outreach-ai-editing",
  );
  await expect(listed.getByRole("link", { name: new RegExp(showAndTellTitle) })).toHaveAttribute(
    "href",
    "/blog/show-and-tell-proactive-agents",
  );
  await expect(listed.getByRole("link", { name: new RegExp(grokBotTitle) })).toHaveAttribute("href", postPath);
});

test("the decision model evals post renders its charts, tools, byline, and FAQ", async ({ page, request }) => {
  const evalsPath = "/blog/decision-model-evals-with-jev";
  const evalsTitle = "I tested 4 AI decision models on 13,000 LinkedIn contacts. The $0 one was just as good.";
  const response = await page.goto(evalsPath);

  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(`${evalsTitle} | Growth Circuit`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(evalsTitle);
  await expect(page.locator(".blog-post-category")).toHaveText("Evals");
  const evalsUpdatedDate = blogPostUpdatedDate("decision-model-evals-with-jev");
  await expect(page.locator('meta[property="article:modified_time"]')).toHaveAttribute("content", evalsUpdatedDate);
  await expect(page.getByText(`Updated ${formatBlogDate(evalsUpdatedDate)}`)).toBeVisible();
  const authorBox = await page.locator(".blog-post-header .blog-author-list").boundingBox();
  const metaBox = await page.locator(".blog-post-header .blog-post-meta").boundingBox();
  const kickerBox = await page.locator(".blog-post-header .blog-post-kicker").boundingBox();
  const updatedBox = await page.locator(".blog-post-header .blog-post-updated").boundingBox();
  expect(authorBox && metaBox && metaBox.y >= authorBox.y + authorBox.height - 2).toBe(true);
  expect(kickerBox && updatedBox && updatedBox.y >= kickerBox.y + kickerBox.height - 2).toBe(true);
  await expect(page.locator(".blog-post-header .blog-post-kicker")).toHaveCSS("font-size", "12px");
  await expect(page.locator(".blog-post-header .blog-post-updated")).toHaveCSS("font-size", "12px");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    `https://growthcircuit.club${evalsPath}/img/social-card.png`,
  );

  const sidebar = page.locator(".blog-post-sidebar");
  await expect(sidebar.getByRole("heading", { name: "Tools", exact: true })).toBeVisible();
  const toolIcons = sidebar.locator(".tool-icon");
  await expect(toolIcons).toHaveCount(5);
  await expect(toolIcons.nth(0)).toHaveAccessibleName("Jev");
  await expect(toolIcons.nth(1)).toHaveAccessibleName("Gemini");
  await expect(toolIcons.nth(2)).toHaveAccessibleName("OpenAI");
  await expect(toolIcons.nth(3)).toHaveAccessibleName("Perplexity");
  await expect(toolIcons.nth(4)).toHaveAccessibleName("OpenRouter");

  const images = [
    ["accuracy-vague-vs-clear.png", "1600", "974"],
    ["three-more-questions.png", "1600", "1252"],
    ["leader-question-three-versions.png", "1600", "700"],
    ["crm-impact-before-after.png", "1600", "680"],
    ["rules-first-vs-model-only.png", "1600", "806"],
    ["free-vs-paid-accuracy.png", "1600", "876"],
    ["profile-data-ablation.png", "1600", "840"],
    ["cost-and-speed.png", "1600", "746"],
    ["weekly-cost-by-experiment.png", "1600", "760"],
  ] as const;
  const rendered = page.locator(".blog-post-body img");
  await expect(rendered).toHaveCount(images.length);
  for (const [index, [file, width, height]] of images.entries()) {
    const image = rendered.nth(index);
    await expect(image).toHaveAttribute("src", `${evalsPath}/img/${file}`);
    await expect(image).toHaveAttribute("width", width);
    await expect(image).toHaveAttribute("height", height);
    await expect(image).toHaveAttribute("loading", "lazy");
    const asset = await request.get(`${evalsPath}/img/${file}`);
    expect(asset.status(), file).toBe(200);
    expect(asset.headers()["content-type"], file).toContain("image/png");
  }

  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) =>
    JSON.parse(text),
  );
  const faq = blocks.find((block) => block["@type"] === "FAQPage");
  expect(faq.mainEntity).toHaveLength(6);
});

test("the AI builders and tastemakers post reads in full without scripts, for people and agents", async ({ browser, request }) => {
  const surveyPath = "/blog/how-ai-pilled-marketers-use-ai";
  const surveyTitle = "How AI is splitting marketers into builders and tastemakers";
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const response = await page.goto(surveyPath);

  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(`${surveyTitle} | Growth Circuit`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(surveyTitle);
  const breadcrumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(breadcrumbs.getByRole("link", { name: "Blog", exact: true })).toHaveAttribute("href", "/blog");
  await expect(breadcrumbs.locator("li")).toHaveCount(2);
  await expect(page.locator(".blog-post-category")).toHaveText("Research");
  const socialImage = `https://growthcircuit.club${surveyPath}/img/cover.png`;
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", socialImage);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute("content", socialImage);
  const png = await (await request.get(new URL(socialImage).pathname)).body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);

  await expect(page.locator(".flow")).toHaveCount(9);
  await expect(page.locator(".flow table")).toHaveCount(9);
  await expect(page.locator("#chart-uses .fan li").first()).toContainText("80%");
  await expect(page.locator(".quote")).toHaveCount(13);
  const luke = page.locator(".quote", { hasText: "Luke Harries" });
  await expect(luke.locator("blockquote")).toContainText("best at the ideas");
  await expect(luke.getByRole("img", { name: "Luke Harries" })).toHaveAttribute("src", "/community/members/luke-harries.jpg");
  await expect(luke.getByRole("link", { name: /^Watch at/ })).toBeVisible();
  // Other pages link to these sections.
  for (const id of ["marketers-are-building-software-not-generating-copy", "the-terminal-beat-the-chat-box-and-the-saas-ui"]) {
    await expect(page.locator(`h2[id="${id}"]`)).toHaveCount(1);
  }

  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) => JSON.parse(text));
  expect(blocks.find((block) => block["@type"] === "FAQPage").mainEntity).toHaveLength(5);
  expect(blocks.find((block) => block["@type"] === "Dataset").variableMeasured).toHaveLength(Object.keys(surveyCharts).length);
  await context.close();

  const markdown = await (await request.get(`${surveyPath}.md`)).text();
  expect(markdown).toContain("| Building tools or automations | 32 (80%) |");
  expect(markdown).toContain("Luke Harries, Head of Growth, ElevenLabs");
  expect(markdown).not.toMatch(/survey-(chart|quote)|<h2/);
});

test("the weekly newsletter system post renders its images, tools, and byline", async ({ page, request }) => {
  const newsletterPath = "/blog/how-our-weekly-newsletter-system-works";
  const newsletterTitle = "How we use Jev to quickly source events for our NYC marketing events newsletter";
  const response = await page.goto(newsletterPath);

  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(`${newsletterTitle} | Growth Circuit`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Every week hundreds of marketers get a list of the best NYC marketing events. Here's how we pull roughly 900 listings, score them with Jev, and narrow them down to 12.",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    `https://growthcircuit.club${newsletterPath}`,
  );
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    `https://growthcircuit.club/og${newsletterPath}.png`,
  );
  const newsletterUpdatedDate = blogPostUpdatedDate("how-our-weekly-newsletter-system-works");
  await expect(page.locator('meta[property="article:modified_time"]')).toHaveAttribute("content", newsletterUpdatedDate);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(newsletterTitle);
  await expect(page.locator(".blog-post-category")).toHaveText("Community ops");
  await expect(page.getByText(`Updated ${formatBlogDate(newsletterUpdatedDate)}`)).toBeVisible();

  const authors = page.locator(".blog-post-header .blog-author");
  await expect(authors).toHaveCount(1);
  await expect(authors.getByRole("link", { name: "Nick Lafferty", exact: true })).toHaveAttribute(
    "href",
    "https://nicklafferty.com",
  );

  const images = [
    ["newsletter-flow-diagram.png", "End-to-end flow of the weekly Growth Circuit newsletter pipeline from Luma crawl and Jev scoring to Loops send and post-send automation", "1600", "900"],
    ["jev-filter-funnel.png", "Funnel diagram from 892 events down to 859 skips, 19 for review and 14 includes", "1500", "690"],
    ["jev-classifier-output.png", "Terminal style table of real classifier output showing include, review and skip decisions with reasons", "1500", "640"],
    ["loops-draft.png", "Loops campaign editor showing the staged newsletter draft", "1440", "1072"],
    ["archive-page.png", "The live archive page for the Dec 7 issue on growthcircuit.club", "1920", "1072"],
  ] as const;
  const rendered = page.locator(".blog-post-body img");
  await expect(rendered).toHaveCount(images.length);
  for (const [index, [file, alt, width, height]] of images.entries()) {
    const image = rendered.nth(index);
    await expect(image).toHaveAttribute("src", `${newsletterPath}/img/${file}`);
    await expect(image).toHaveAttribute("alt", alt);
    await expect(image).toHaveAttribute("width", width);
    await expect(image).toHaveAttribute("height", height);
    await expect(image).toHaveAttribute("loading", "lazy");
  }

  const sidebar = page.locator(".blog-post-sidebar");
  await expect(sidebar.getByRole("heading", { name: "Tools", exact: true })).toBeVisible();
  await expect(sidebar.locator(".sidebar-email-cta")).toBeVisible();
  const toolIcons = sidebar.locator(".tool-icon");
  const toolNames = ["Grok Bot", "Jev", "Notion", "Loops", "Luma"] as const;
  await expect(toolIcons).toHaveCount(toolNames.length);
  for (const [index, name] of toolNames.entries()) {
    await expect(toolIcons.nth(index)).toHaveAccessibleName(name);
    await expect(toolIcons.nth(index).locator("img")).toHaveAttribute("src", /^\/tool-icons\/.+\.(svg|png)$/);
  }
  await expect(sidebar.getByRole("link", { name: "Loops" })).toHaveAttribute("href", "https://loops.so");
  await expect(sidebar.getByRole("link", { name: "Luma" })).toHaveAttribute("href", "https://luma.com");
  await expect(sidebar.getByRole("link", { name: "Notion" })).toHaveAttribute("href", "https://www.notion.so");
  await expect(page.getByRole("heading", { level: 2, name: "Building one for your own city" })).toBeVisible();
  await expect(page.locator(".blog-post-body")).toContainText(
    "The pattern itself is simple enough to recreate for any city or niche",
  );
  await expect(page.getByRole("link", { name: "Growth-Circuit/newsletter-events" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "growthcircuit.club/newsletter" })).toHaveAttribute(
    "href",
    "https://growthcircuit.club/newsletter",
  );
  await expect(page.getByRole("link", { name: "The Dec 7 issue" })).toHaveAttribute(
    "href",
    "https://growthcircuit.club/newsletter/2026-12-07/",
  );

  for (const file of ["hero.png", ...images.map(([file]) => file)]) {
    const image = await request.get(`${newsletterPath}/img/${file}`);
    expect(image.status(), file).toBe(200);
    expect(image.headers()["content-type"], file).toContain("image/png");
  }
});

test("the post renders the byline, formatting, and structured data", async ({ page }) => {
  const response = await page.goto(postPath);

  expect(response?.ok()).toBe(true);
  await expect(page).toHaveTitle(`${title} | Growth Circuit`);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    "content",
    "Growth Circuit runs on a small team of Grok Bot specialists plus one supervisor bot. Here's what each bot does and what Lucy and I still decide.",
  );
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `https://growthcircuit.club${postPath}`);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", `https://growthcircuit.club/og${postPath}.png`);
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
  const postUpdatedDate = blogPostUpdatedDate("how-we-run-growth-circuit-with-grok-bot");
  await expect(page.locator('meta[property="article:modified_time"]')).toHaveAttribute("content", postUpdatedDate);
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.locator(".blog-post-category")).toHaveText("Community ops");
  await expect(page.getByText(`Updated ${formatBlogDate(postUpdatedDate)}`)).toBeVisible();

  const authors = page.locator(".blog-author");
  await expect(authors).toHaveCount(2);
  await expect(authors.nth(0).getByRole("img", { name: "Nick Lafferty" })).toHaveAttribute("src", "/hosts/nick-lafferty.jpg");
  await expect(authors.nth(0).getByRole("link", { name: "Nick Lafferty", exact: true })).toHaveAttribute(
    "href",
    "https://nicklafferty.com",
  );
  await expect(authors.nth(0).getByRole("link", { name: "Nick Lafferty on LinkedIn" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/nicklafferty/",
  );
  await expect(authors.nth(0).getByText("Profound")).toBeVisible();
  await expect(authors.nth(1).getByRole("img", { name: "Lucy Hoyle" })).toHaveAttribute(
    "src",
    "/hosts/lucy-hoyle-blurred.jpg",
  );
  await expect(authors.nth(1).getByRole("link", { name: "Lucy Hoyle", exact: true })).toHaveCount(0);
  await expect(authors.nth(1).getByRole("link", { name: "Lucy Hoyle on LinkedIn" })).toHaveAttribute(
    "href",
    "https://www.linkedin.com/in/lucyjanehoyle",
  );
  await expect(authors.nth(1).getByText("Carta")).toBeVisible();

  await expect(page.getByRole("heading", { level: 2, name: "Why we use bots to run a community" })).toBeVisible();

  const images = [
    ["grok-bot.png", "Grok Bot, Growth Circuit's supervisor bot", "1672", "941"],
    ["operator.png", "Operator bot", "1672", "941"],
    ["newsletter.png", "Newsletter bot", "1672", "941"],
    ["documenter.png", "Documenter bot", "1672", "941"],
    ["website.png", "Website bot", "1672", "940"],
    ["spam-protector.png", "Spam Protector bot", "1672", "941"],
    ["image-generation.png", "Image Generation bot", "1672", "941"],
    ["community-abm.png", "Community ABM bot", "1672", "941"],
    ["writing-style.png", "Writing Style bot", "1672", "941"],
  ] as const;
  const rendered = page.locator(".blog-post-body img");
  await expect(rendered).toHaveCount(images.length);
  for (const [index, [file, alt, width, height]] of images.entries()) {
    const image = rendered.nth(index);
    await expect(image).toHaveAttribute("src", `${postPath}/img/${file}`);
    await expect(image).toHaveAttribute("alt", alt);
    await expect(image).toHaveAttribute("width", width);
    await expect(image).toHaveAttribute("height", height);
    await expect(image).toHaveAttribute("loading", "lazy");
  }
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  await expect(page.getByRole("columnheader", { name: "Bot" })).toBeVisible();
  await expect(page.getByRole("cell", { name: "Spam Protector" })).toBeVisible();
  await expect(page.getByRole("link", { name: "running Knock's marketing org with Grok Bot" })).toHaveAttribute(
    "href",
    "https://knock.app/blog/grok-bot-marketing-org",
  );
  await expect(page.getByRole("heading", { level: 2, name: "FAQ" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3, name: "How do I join Growth Circuit?" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 3 })).toHaveCount(6);

  const blocks = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((text) =>
    JSON.parse(text),
  );
  const article = blocks.find((block) => block["@type"] === "Article");
  const faq = blocks.find((block) => block["@type"] === "FAQPage");
  const crumbs = blocks.find((block) => block["@type"] === "BreadcrumbList");
  expect(article.author).toHaveLength(2);
  expect(article.author.map((person: { "@type": string; name: string }) => person["@type"])).toEqual(["Person", "Person"]);
  expect(article.author.map((person: { name: string }) => person.name)).toEqual(["Nick Lafferty", "Lucy Hoyle"]);
  expect(article.headline).toBe(title);
  expect(article.datePublished).toBe("2026-10-07");
  expect(article.dateModified).toBe(postUpdatedDate);
  expect(article.publisher.name).toBe("Growth Circuit");
  expect(faq.mainEntity).toHaveLength(6);
  expect(faq.mainEntity[0]["@type"]).toBe("Question");
  const visibleFaq = await page.locator(".blog-post-body h3").evaluateAll((headings) =>
    headings.map((heading) => ({
      question: heading.textContent?.trim() ?? "",
      answer: heading.nextElementSibling?.textContent?.replace(/\s+/g, " ").trim() ?? "",
    })),
  );
  expect(
    faq.mainEntity.map((entry: { name: string; acceptedAnswer: { text: string } }) => ({
      question: entry.name,
      answer: entry.acceptedAnswer.text,
    })),
  ).toEqual(visibleFaq);
  expect(crumbs.itemListElement.map((item: { name: string }) => item.name)).toEqual(["Home", "Blog", title]);
});

test("post images are served as pngs and the old screenshot URLs redirect", async ({ request }) => {
  const files = [
    "grok-bot.png",
    "operator.png",
    "newsletter.png",
    "documenter.png",
    "website.png",
    "spam-protector.png",
    "image-generation.png",
    "community-abm.png",
    "writing-style.png",
    "grok-bot-front-door.png",
    "newsletter-weekly-draft.png",
  ];
  for (const file of files) {
    const response = await request.get(`${postPath}/img/${file}`);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  }

  const redirects = [
    ["/blog/grok-bot-front-door.png", `${postPath}/img/grok-bot-front-door.png`],
    ["/blog/newsletter-weekly-draft.png", `${postPath}/img/newsletter-weekly-draft.png`],
  ];
  for (const [from, to] of redirects) {
    const response = await request.get(from, { maxRedirects: 0 });
    expect(response.status()).toBe(301);
    expect(response.headers().location).toContain(to);
  }
});

test("the Oct 23 Show & Tell post renders tool icons and members in a sidebar", async ({ page }) => {
  const showAndTellPath = "/blog/show-and-tell-proactive-agents";
  const response = await page.goto(showAndTellPath);
  expect(response?.ok()).toBe(true);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Show & Tell: Proactive Agents, Jev and Agent Marketing",
  );

  // Show & Tell posts use a sidebar layout for tools and members
  const sidebar = page.locator(".blog-post-sidebar");
  await expect(sidebar).toBeVisible();
  await expect(sidebar.getByRole("heading", { name: "Tools we talked about" })).toBeVisible();
  await expect(sidebar.getByRole("heading", { name: "Who was there" })).toBeVisible();

  const toolIcons = sidebar.locator(".tool-icon");
  const toolNames = [
    "Grok Bot",
    "Jev",
    "Notion",
    "Hermes",
    "Claude",
    "Instinct",
    "OpenRouter",
    "Webflow",
    "Wispr Flow",
  ];
  await expect(toolIcons).toHaveCount(toolNames.length);
  for (const [index, name] of toolNames.entries()) {
    await expect(toolIcons.nth(index)).toHaveAccessibleName(name);
    await expect(toolIcons.nth(index).locator("img")).toHaveAttribute("src", new RegExp(`^/tool-icons/.+\\.(svg|png)$`));
  }
  await expect(sidebar.getByRole("link", { name: "Notion" })).toHaveAttribute("href", "https://www.notion.so");

  const memberCards = sidebar.locator(".post-members-list .blog-author");
  const members = [
    ["Nick Lafferty", "/people/nicklafferty", "/community/members/nick-lafferty.jpeg"],
    ["Lucy Hoyle", "/people/lucy-jane-hoyle", "/community/members/lucy-hoyle.png"],
    ["Andy Dabinett", "https://www.linkedin.com/in/andy-dabinett", "/community/members/andy-dabinett.jpg"],
    ["David Ronen", "https://www.linkedin.com/in/david-ronen", "/community/members/david-ronen.jpg"],
    ["Rohit Khanna", "https://www.linkedin.com/in/rohitkkhanna", "/community/members/rohit-khanna.jpg"],
    ["Will Leatherman", "https://www.linkedin.com/in/willleatherman", "/community/members/will-leatherman.jpg"],
    ["Felicia Baskin", "https://www.linkedin.com/in/feliciabaskin", "/community/members/felicia-baskin.jpg"],
    ["Daphne Earp Hoppenot", "https://www.linkedin.com/in/daphneearp", "/community/members/daphne-earp-hoppenot.jpg"],
    ["Hayley Brunetto", "https://www.linkedin.com/in/hayley-brunetto/", "/community/members/hayley-brunetto.jpg"],
  ] as const;
  await expect(memberCards).toHaveCount(members.length);
  for (const [index, [name, href, photo]] of members.entries()) {
    const card = memberCards.nth(index);
    await expect(card.getByRole("link", { name, exact: true })).toHaveAttribute("href", href);
    await expect(card.getByRole("img", { name, exact: true })).toHaveAttribute("src", photo);
  }
  await expect(memberCards.getByText("Andy McCutcheon")).toHaveCount(0);
  await expect(memberCards.getByText("Technical PM, Brand Networks")).toBeVisible();
  await expect(memberCards.getByText("Agentic Growth Architect")).toBeVisible();
  await expect(memberCards.filter({ hasText: "Hayley Brunetto" }).locator(".blog-author-role")).toHaveCount(0);
  await expect(memberCards.filter({ hasText: "David Ronen" }).locator(".blog-author-role")).toHaveText("Agentic Growth Architect");
  await expect(memberCards.filter({ hasText: "Felicia Baskin" }).locator(".blog-author-role")).toHaveText("Content and SEO leader");

  // Tools and members are NOT in the header for Show & Tell posts (they're in the sidebar)
  const header = page.locator(".blog-post-header");
  await expect(header.locator(".tool-icon")).toHaveCount(0);
  await expect(header.locator(".post-members-list")).toHaveCount(0);
});

test("Oct 23 attendees are not listed on the homepage, the member directory, or the sitemap", async ({ page, request }) => {
  const names = [
    "Andy Dabinett",
    "David Ronen",
    "Rohit Khanna",
    "Will Leatherman",
    "Felicia Baskin",
    "Daphne Earp Hoppenot",
    "Hayley Brunetto",
  ];
  const handles = [
    "andy-dabinett",
    "david-ronen",
    "rohit-khanna",
    "will-leatherman",
    "felicia-baskin",
    "daphne-earp-hoppenot",
    "hayley-brunetto",
  ];

  await page.goto("/");
  for (const name of names) {
    await expect(page.locator(".strip .stopname").filter({ hasText: name })).toHaveCount(0);
  }
  await expect(page.locator(".strip .stopname").filter({ hasText: /^Andy McCutcheon$/ })).toBeVisible();

  await page.goto("/people");
  for (const name of names) {
    await expect(page.getByRole("heading", { name, exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole("heading", { name: "Nick Lafferty", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Lucy Hoyle", exact: true })).toBeVisible();

  for (const handle of handles) {
    expect((await request.get(`/people/${handle}`, { maxRedirects: 0 })).status()).toBe(404);
  }

  const index = await request.get("/sitemap-index.xml");
  expect(index.ok()).toBe(true);
  let combined = await index.text();
  const children = [...combined.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  for (const pathname of children) {
    const child = await request.get(pathname);
    expect(child.ok()).toBe(true);
    combined += await child.text();
  }
  for (const handle of handles) {
    expect(combined).not.toContain(`/people/${handle}`);
  }
});

test("the tool icon row and member card leave an existing post unchanged", async ({ page }) => {
  await page.goto(postPath);
  await expect(page.locator(".tool-icon")).toHaveCount(0);
  await expect(page.locator(".post-members-list")).toHaveCount(0);
});

test("the blog feed and sitemap include the post", async ({ request }) => {
  const feed = await request.get("/blog/rss.xml");
  expect(feed.ok()).toBe(true);
  expect(feed.headers()["content-type"]).toContain("xml");
  const rss = await feed.text();
  expect(rss).toContain("<rss");
  expect(rss).toContain(title);
  expect(rss).toContain(postPath);
  expect(rss).toContain("I tested 4 AI decision models on 13,000 LinkedIn contacts. The $0 one was just as good.");
  expect(rss).toContain("/blog/decision-model-evals-with-jev");
  expect(rss).toContain("How we use Jev to quickly source events for our NYC marketing events newsletter");
  expect(rss).toContain("/blog/how-our-weekly-newsletter-system-works");
  expect(rss).toContain("How AI is splitting marketers into builders and tastemakers");
  expect(rss).toContain("/blog/how-ai-pilled-marketers-use-ai");
  expect(rss).toContain("Show &amp; Tell: LinkedIn Job Roundups, Website Visitor Outreach and an AI Content Editor");
  expect(rss).toContain("/blog/show-and-tell-job-roundups-visitor-outreach-ai-editing");
  expect(rss).toContain("Nick Lafferty");
  expect(rss).toContain("Lucy Hoyle");

  const index = await request.get("/sitemap-index.xml");
  expect(index.ok()).toBe(true);
  const indexXml = await index.text();
  const children = [...indexXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  expect(children.length).toBeGreaterThan(0);
  let combined = indexXml;
  for (const pathname of children) {
    const child = await request.get(pathname);
    expect(child.ok()).toBe(true);
    combined += await child.text();
  }
  expect(combined).toContain("/blog/decision-model-evals-with-jev");
  expect(combined).toContain("/blog/how-we-run-growth-circuit-with-grok-bot");
  expect(combined).toContain("/blog/how-our-weekly-newsletter-system-works");
  expect(combined).toContain("/blog/how-ai-pilled-marketers-use-ai");
  expect(combined).toContain("/blog/show-and-tell-proactive-agents");
  expect(combined).toContain("/blog/show-and-tell-job-roundups-visitor-outreach-ai-editing");
  expect(combined).toMatch(/\/blog\/?(<\/loc>)/);
  expect(combined).not.toContain("/blog/rss.xml");
});

import { describe, expect, it } from "vitest";
import { listPublishedJobsIssues } from "@/lib/jobs-issues";
import { listPublishedNewsletterIssues } from "@/lib/newsletter-issues";
import {
  extractRecurringGroups,
  parseJobsIssueListings,
  parseNewsletterEvents,
  summarizeNewsletterIssue,
} from "@/lib/newsletter-roundups";

describe("parseNewsletterEvents", () => {
  it("parses both NYC Events This Week and Coming up bullets with accurate tags", () => {
    const body = `
Hey y'all,

## NYC Events This Week

- Mon 12/14 @ 6-9pm - [**HeyGen Workshop: New York**](https://luma.com/heygen-hvl4) (Chelsea, free, make your own AI video twin)
- Mon 12/14 @ 6-7pm - [**Stand out on LinkedIn**](https://luma.com/r0yrir43) (online, free/approval)
- Thu 12/10 @ 6-9pm - [**Take This Offline: Women's Happy Hour**](https://luma.com/wg4iqahy) (DUMBO, free/approval)
- Tue 12/8 @ 7-9:30pm - [**The GTM Engineer Gala**](https://luma.com/4vwz7bp1) (Midtown, paid)

## Coming up

- Thu 12/3 @ 6-9pm - [**GTM Show & Tell @ World Trade Center + $1k Prize**](https://luma.com/gtm-show-and-tell) (Financial District, free/approval, hosted by Deepline)
- Sat 1/16 @ 9am-6pm - [**Cold Call: The GTM Hackathon**](https://luma.com/gtm-hack-nyc) (NYC, free/approval, agents do the selling)

## Best thing I read this week

- [**Not an event**](https://example.com/article)
`;

    const events = parseNewsletterEvents(body);
    expect(events).toHaveLength(6);

    expect(events[0]).toEqual({
      dateTime: "Mon 12/14 @ 6-9pm",
      title: "HeyGen Workshop: New York",
      url: "https://luma.com/heygen-hvl4",
      details: "Chelsea, free, make your own AI video twin",
      locationTag: "manhattan",
      pricingTag: "free",
      isWorkshopOrDemo: true,
      section: "this-week",
    });

    expect(events[1]).toMatchObject({
      title: "Stand out on LinkedIn",
      locationTag: "online",
      pricingTag: "approval",
      isWorkshopOrDemo: false,
      section: "this-week",
    });

    expect(events[2]).toMatchObject({
      title: "Take This Offline: Women's Happy Hour",
      locationTag: "brooklyn",
      pricingTag: "approval",
      section: "this-week",
    });

    expect(events[3]).toMatchObject({
      title: "The GTM Engineer Gala",
      locationTag: "manhattan",
      pricingTag: "paid",
      section: "this-week",
    });

    // $1k prize should not be misclassified as a paid ticket
    expect(events[4]).toMatchObject({
      title: "GTM Show & Tell @ World Trade Center + $1k Prize",
      locationTag: "manhattan",
      pricingTag: "approval",
      isWorkshopOrDemo: true,
      section: "coming-up",
    });

    expect(events[5]).toMatchObject({
      locationTag: "nyc",
      pricingTag: "approval",
      isWorkshopOrDemo: true,
      section: "coming-up",
    });
  });

  it("handles Cool NYC Events This Week headings, em dashes, and nested parens/links in details", () => {
    const body = `
## Cool NYC Events This Week

- Mon 12/7 @ 6-8:45pm — [**Deepline GTM + AI Lightning Talks NYC**](https://luma.com/tnz8kiaa) (Midtown South, free/approval, speakers from Ramp, Profound(not me), Dust)
- Wed 12/9 @ 6-9pm - [**Marketing Engineer Meetup NYC**](https://luma.com/rt58bcqc) (Union Square, free/approval, [Lucy](https://www.linkedin.com/in/lucyjanehoyle) and I are both speaking)
`;

    const events = parseNewsletterEvents(body);
    expect(events).toHaveLength(2);
    expect(events[0].details).toBe("Midtown South, free/approval, speakers from Ramp, Profound(not me), Dust");
    expect(events[0].isWorkshopOrDemo).toBe(true);
    expect(events[1].details).toBe("Union Square, free/approval, Lucy and I are both speaking");
    expect(events[1].locationTag).toBe("manhattan");
  });

  it("parses every published newsletter issue cleanly", async () => {
    const issues = await listPublishedNewsletterIssues();
    expect(issues.length).toBeGreaterThanOrEqual(13);

    for (const issue of issues) {
      const summary = summarizeNewsletterIssue(issue.body);
      expect(summary.eventCount, issue.slug).toBeGreaterThan(0);
      expect(summary.highlights.length, issue.slug).toBeGreaterThan(0);
      expect(summary.highlights.length, issue.slug).toBeLessThanOrEqual(3);
    }

    const latest = issues[0];
    const latestEvents = parseNewsletterEvents(latest.body);
    expect(latestEvents.some((e) => e.section === "this-week")).toBe(true);
    expect(latestEvents.some((e) => e.section === "coming-up")).toBe(true);
  });
});

describe("extractRecurringGroups", () => {
  it("derives recurring NYC groups deterministically from published newsletter issues", async () => {
    const issues = await listPublishedNewsletterIssues();
    const groups = extractRecurringGroups(issues);

    expect(groups.length).toBeGreaterThanOrEqual(8);
    for (const group of groups) {
      expect(group.issueCount, group.name).toBeGreaterThanOrEqual(2);
      expect(group.eventCount, group.name).toBeGreaterThanOrEqual(2);
    }

    const names = new Set(groups.map((g) => g.name));
    expect(names.has("Good Friends Run Club")).toBe(true);
    expect(names.has("Profound")).toBe(true);
    expect(names.has("Claude for Marketers")).toBe(true);
    expect(names.has("Deepline")).toBe(true);
    expect(names.has("Superpath")).toBe(true);
    expect(names.has("App Growth LIVE")).toBe(true);
    // Digital Marketers NYC only appears in 1 issue so far, so it must not be fabricated as recurring
    expect(names.has("Digital Marketers NYC")).toBe(false);
  });

  it("excludes a single event merely promoted across multiple weeks", () => {
    const fakeIssues = [
      {
        slug: "2026-10-18",
        publishedAt: "2026-10-18",
        body: "## Coming up\n- Wed 11/4 @ 6pm - [**Superpath One-Off**](https://luma.com/superpath-only) (online, free)\n",
      },
      {
        slug: "2026-10-25",
        publishedAt: "2026-10-25",
        body: "## NYC Events This Week\n- Wed 11/4 @ 6pm - [**Superpath One-Off**](https://luma.com/superpath-only) (online, free)\n",
      },
    ];
    expect(extractRecurringGroups(fakeIssues)).toEqual([]);
  });
});

describe("parseJobsIssueListings", () => {
  it("parses all curated jobs and salary ranges from published jobs issues", async () => {
    const jobsIssues = await listPublishedJobsIssues();
    expect(jobsIssues.length).toBeGreaterThanOrEqual(1);

    const nov3 = jobsIssues.find((issue) => issue.slug === "2026-11-03");
    expect(nov3).toBeDefined();

    const listings = parseJobsIssueListings(nov3!);
    expect(listings).toHaveLength(15);

    const categories = new Set(listings.map((item) => item.category));
    expect(categories).toEqual(new Set(["Marketing Engineer", "GTM Engineer", "Growth Engineer"]));

    const vercel = listings.find((item) => item.company === "Vercel");
    expect(vercel).toMatchObject({
      category: "GTM Engineer",
      role: "GTM Engineer",
      location: "Hybrid (SF, NYC or Austin)",
      level: "mid/senior",
      salary: "$180K–$295K base for SF",
      isNyc: true,
      minSalaryK: 180,
      maxSalaryK: 295,
    });

    const bamboo = listings.find((item) => item.company === "Bamboo AI");
    expect(bamboo).toMatchObject({
      salary: "Not listed",
      minSalaryK: null,
      maxSalaryK: null,
      isNyc: true,
    });

    const toast = listings.find((item) => item.company === "Toast");
    expect(toast).toMatchObject({
      isRemote: true,
      isNyc: false,
      minSalaryK: 97,
      maxSalaryK: 198,
    });
  });
});

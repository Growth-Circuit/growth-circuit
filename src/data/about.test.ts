import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ABOUT_DESCRIPTION,
  ABOUT_LLMS_DESCRIPTION,
  ABOUT_TITLE,
  aboutFaq,
  aboutFounders,
  aboutIntro,
  aboutPartsPlain,
  aboutSections,
} from "@/data/about";
import { SITE_DESCRIPTION } from "@/lib/seo";

function walkStrings(value: unknown, found: string[]) {
  if (typeof value === "string") found.push(value);
  else if (Array.isArray(value)) value.forEach((item) => walkStrings(item, found));
  else if (value && typeof value === "object") Object.values(value).forEach((item) => walkStrings(item, found));
}

describe("about page copy", () => {
  it("keeps Nick's about line off the shared site description", () => {
    expect(ABOUT_DESCRIPTION).toBe(
      "Growth Circuit is a global community of marketing engineers, started by Nick Lafferty (Profound) and Lucy Hoyle (Carta) as a place to gather talented builders in marketing and growth.",
    );
    expect(SITE_DESCRIPTION).toBe("Growth Circuit is a global community of marketing engineers.");
    expect(ABOUT_TITLE).toBe("About Growth Circuit");
    expect(ABOUT_LLMS_DESCRIPTION).toBe("who runs Growth Circuit and what it does");
  });

  it("matches the supplied copy, including missing periods", () => {
    expect(aboutIntro.map(aboutPartsPlain)).toEqual([
      "Growth Circuit is a community of marketing engineers to share what they're building and learn from each other. Created by Lucy Hoyle (Senior Content Engineer Carta) and Nick Lafferty (Founding Marketing Engineer at Profound)",
      "Nick and Lucy started Growth Circuit in New York City in September 2026 with the goal of bringing marketing engineers together. They host in-person events in their Brooklyn home in Park Slope, run a newsletter curating weekly events in NYC and marketing engineer jobs",
      "Marketers who build tools and systems at their companies are often the only one like them on the team. People were building on their own, and they wanted to meet other people like them.",
    ]);

    const [does, audience, join] = aboutSections;
    expect(does.heading).toBe("What Growth Circuit Does");
    expect(does.blocks[0].type).toBe("ul");
    if (does.blocks[0].type !== "ul") throw new Error("expected a list");
    expect(does.blocks[0].items.map(aboutPartsPlain)).toEqual([
      "Big NYC events. In person, public events ranging from 30 to 100 people. Our Launch Party in Park Slope on Sep 13, 2026 had 39 people register, our next House Party on Oct 11 sold out all 40 RSVPs, and Friendsgiving hosted about 20 people on Nov 15.",
      "Show & Tell. A casual online session where people get 5 minutes to show something they built with AI, whether it's half baked or finished, and talk through what's working. No sales pitches.",
      "Good Friends Run Club. Fridays at 7am at Grand Army Plaza in Prospect Park.",
      "The newsletter. A short weekly email from Nick and Lucy with five NYC events worth leaving the apartment for. It's free, and every issue since Sep 21, 2026 is archived.",
    ]);
    expect(does.blocks[1].type).toBe("p");
    if (does.blocks[1].type !== "p") throw new Error("expected a paragraph");
    expect(aboutPartsPlain(does.blocks[1].parts)).toBe("Every event is on our Luma calendar and on the events page.");

    expect(audience.heading).toBe("Who Growth Circuit is for");
    expect(audience.blocks[0].type).toBe("p");
    if (audience.blocks[0].type !== "p") throw new Error("expected a paragraph");
    expect(aboutPartsPlain(audience.blocks[0].parts)).toBe(
      "Growth Circuit is for Marketers who build: marketing engineers, growth operators, GTM engineers and people who do the growth and marketing work themselves, mostly at B2B product companies. Most of our events are focused on NYC, but you don't need to live here to join.",
    );

    expect(join.heading).toBe("How to join");
    expect(join.blocks[0].type).toBe("ol");
    if (join.blocks[0].type !== "ol") throw new Error("expected a list");
    expect(join.blocks[0].items.map(aboutPartsPlain)).toEqual([
      "Subscribe to the newsletter.",
      "Come to one of our events.",
    ]);

    expect(aboutFaq.map((item) => `${item.question} ${item.answer}`)).toEqual([
      "What is Growth Circuit? A place for marketers who build, marketing engineers, to share what they're building and learn from each other. It started in New York, and it runs public events, online Show & Tells, a weekly newsletter and small invite-only dinners.",
      "Why does Growth Circuit exist? Because marketers who build are often the only one like them at their company. They didn't have a place to share what they're working on and learn from each other. Nick and Lucy started Growth Circuit to be that place.",
      "What is a marketing engineer? A marketer who builds tools and systems.",
      "Who runs it? Nick Lafferty and Lucy Hoyle.",
      "Do I have to live in New York? No. The in-person events are in NYC, but Show & Tell is online. If you're outside NYC, applying adds you to the global waitlist.",
      "What happens at Show & Tell? People each get 5 minutes to demo something they built with AI. It can be a half baked idea or something finished. It's remote, there are no sales pitches, and nobody has to present.",
      "How do I get invited to the supper club? Come to a public event. Nick and Lucy invite people they've met there.",
    ]);
  });

  it("uses real photos and the roles from the copy, with no em dashes", () => {
    expect(aboutFounders.map((person) => [person.name, person.role, person.photo])).toEqual([
      ["Lucy Hoyle", "Senior Content Engineer Carta", "/community/members/lucy-hoyle.png"],
      ["Nick Lafferty", "Founding Marketing Engineer at Profound", "/community/members/nick-lafferty.jpeg"],
    ]);
    for (const person of aboutFounders) {
      expect(existsSync(new URL(`../../public${person.photo}`, import.meta.url))).toBe(true);
    }

    const strings: string[] = [];
    walkStrings({ aboutIntro, aboutSections, aboutFaq, aboutFounders, ABOUT_DESCRIPTION }, strings);
    for (const value of strings) {
      expect(value).not.toContain("—");
      expect(value).not.toContain("–");
    }
    const source = readFileSync(new URL("./about.ts", import.meta.url), "utf8");
    expect(source).not.toContain("—");
    expect(source).not.toContain("–");
  });
});

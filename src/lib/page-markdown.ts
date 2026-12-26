import { communityCompanies, featuredMembers } from "@/data/featured-community";
import { homepageFaq } from "@/data/homepage-faq";
import { surveyMarkdown } from "@/lib/ai-survey";
import { formatAuthorNames, formatBlogDate } from "@/lib/blog";
import type { BlogPostData } from "@/lib/blog-schema";
import { HOME_DESCRIPTION, HOME_LEDE, HOME_TITLE } from "@/lib/page-copy";

const SITE = "https://growthcircuit.club";

const siteLinks = [
  ["Events", "/events"],
  ["This week's NYC marketing events", "/this-week"],
  ["Newsletter", "/newsletter"],
  ["Blog", "/blog"],
  ["Jobs", "/jobs"],
  ["Questions marketers ask about AI", "/q"],
  ["Community", "/community"],
  ["Member projects", "/people"],
  ["About", "/about"],
] as const;

const linkList = siteLinks.map(([name, path]) => `- [${name}](${SITE}${path})`);

/** Turns the HTML our posts use into Markdown and makes every link absolute. Code blocks are left alone. */
export function cleanPostMarkdown(body: string, path: string) {
  return body
    .split(/(^```[\s\S]*?^```$|`[^`\n]+`)/m)
    .map((part, index) => index % 2 ? part : part
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/^[ \t]*<img\b(?:"[^"]*"|[^">])*>/gm, (tag) => {
        const read = (name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? "";
        return `![${read("alt")}](${read("src")})\n`;
      })
      .replace(/[ \t]*<(summary|p class="section-takeaway-label")>([\s\S]*?)<\/(?:summary|p)>/g, "**$2**\n")
      .replace(/<a\b[^>]*\bhref="([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, "[$2]($1)")
      .replace(/<br\s*\/?>/g, "\n")
      .replace(/^[ \t]*<\/?(?:p|figcaption)\b[^>]*>|<\/(?:p|figcaption)>/gm, "")
      .replace(/<\/?(?:aside|details|figure|picture|source|div|span|strong|em|p|figcaption)\b[^>]*>/g, "")
      .replace(/\]\(\/(?!\/)/g, `](${SITE}/`)
      .replace(/\]\(#/g, `](${SITE}${path}#`))
    .join("")
    .replace(/^[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function renderPostMarkdown(input: {
  path: string;
  data: Pick<BlogPostData, "title" | "description" | "publishDate" | "updatedDate">;
  body: string;
  authors: Array<{ name: string }>;
  questions: Array<{ title: string; path: string }>;
}) {
  const { path, data, body, authors, questions } = input;
  const updated = data.updatedDate && data.updatedDate !== data.publishDate ? ` Updated ${formatBlogDate(data.updatedDate)}.` : "";
  return [
    `# ${data.title}`,
    "",
    `> ${data.description}`,
    "",
    `By ${formatAuthorNames(authors)}, Growth Circuit. Published ${formatBlogDate(data.publishDate)}.${updated}`,
    "",
    `Page: ${SITE}${path}`,
    "",
    cleanPostMarkdown(surveyMarkdown(body), path),
    "",
    ...(questions.length ? ["## Questions this post helps answer", "", ...questions.map((q) => `- [${q.title}](${SITE}${q.path})`), ""] : []),
    "## More from Growth Circuit",
    "",
    ...linkList,
    "",
  ].join("\n");
}

/** The homepage as Markdown. `page-markdown.test.ts` fails if this copy drifts from the page. */
export const homepageCopy = {
  heading: "Find the best NYC events for marketers",
  events: "Find our next NYC gathering or online show & tell. Come solo, bring a friend, and meet the people behind the work.",
  ways: [
    ["Meet your people.", "Come to a public NYC event. Talk about what you’re working on. Leave with someone you want to keep in touch with."],
    ["Get another perspective.", "A question about your stack. An experiment that surprised you. WhatsApp is where the conversation carries on between events."],
    ["Bring what you’re building.", "Share the workflow, tool, or scrappy first version you’ve been working on. Find people who understand the problem and can compare notes."],
  ],
  hosts: "We’re Nick and Lucy. We started Growth Circuit to meet more people building things in marketing, growth, and AI. Come say hello.",
};

export function renderHomeMarkdown() {
  return [
    `# ${HOME_TITLE}`,
    "",
    `> ${HOME_DESCRIPTION}`,
    "",
    `Page: ${SITE}/`,
    "",
    `## ${homepageCopy.heading}`,
    "",
    HOME_LEDE,
    "",
    `Subscribe free: ${SITE}/newsletter`,
    "",
    "## Events",
    "",
    homepageCopy.events,
    "",
    "- [Calendar on Luma](https://luma.com/growth-circuit)",
    `- [Growth Circuit events](${SITE}/events)`,
    "",
    "## Growth is better in good company",
    "",
    ...homepageCopy.ways.flatMap(([title, text]) => [`### ${title}`, "", text, ""]),
    "## Meet the community",
    "",
    `Growth Circuit members include marketers from ${communityCompanies.map((company) => company.name).join(", ")}.`,
    "",
    ...featuredMembers.map((member) => `- [${member.name}](${member.linkedin}), ${member.company}: ${member.detail}`),
    "",
    "## Who runs it",
    "",
    homepageCopy.hosts,
    "",
    "Growth Circuit is run by [Nick Lafferty](https://www.linkedin.com/in/nicklafferty/) at Profound and [Lucy Hoyle](https://www.linkedin.com/in/lucyjanehoyle) at Carta.",
    "",
    "## A few things you might be wondering",
    "",
    ...homepageFaq.flatMap((item) => [`### ${item.question}`, "", item.answer, ""]),
    "## More from Growth Circuit",
    "",
    ...linkList,
    "",
  ].join("\n");
}

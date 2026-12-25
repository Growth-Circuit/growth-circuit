import { ABOUT_LLMS_DESCRIPTION, ABOUT_PATH } from "@/data/about";
import { SITE_DESCRIPTION } from "@/lib/seo";
import { QUESTIONS_DESCRIPTION, NEWSLETTER_DESCRIPTION, PEOPLE_DESCRIPTION, SHIP_OR_SKIP_DESCRIPTION } from "@/lib/page-copy";

const siteUrl = import.meta.env.PUBLIC_SITE_URL || "https://growthcircuit.club";

export const LLMS_RECENT_NEWSLETTERS = 3;
export const LLMS_RECENT_POSTS = 3;

export interface LlmsEntry {
  title: string;
  description: string;
  path: string;
}

export interface LlmsTxtInput {
  posts: LlmsEntry[];
  questions: LlmsEntry[];
  newsletters: LlmsEntry[];
  jobs: LlmsEntry[];
}

function oneLine(value: string) {
  return value.replace(/\s*—\s*/g, ", ").replace(/\s+/g, " ").trim();
}

function absolute(path: string) {
  return new URL(path, siteUrl).toString();
}

function link(entry: LlmsEntry) {
  const title = oneLine(entry.title);
  const description = oneLine(entry.description);
  return `- [${title}](${absolute(entry.path)}): ${description}`;
}

function section(heading: string, entries: LlmsEntry[]) {
  return [`## ${heading}`, "", ...entries.map(link), ""];
}

export function renderLlmsTxt(input: LlmsTxtInput) {
  const lines = [
    "# Growth Circuit",
    "",
    `> ${SITE_DESCRIPTION}`,
    "",
    "NYC-first events plus a global community, run by Nick Lafferty and Lucy Hoyle. The weekly NYC marketing events newsletter covers gatherings in New York and online.",
    "",
    ...section("Home", [{ title: "Home", path: "/", description: SITE_DESCRIPTION }]),
    ...section("About", [{ title: "About", path: ABOUT_PATH, description: ABOUT_LLMS_DESCRIPTION }]),
    ...section("Events", [
      { title: "Events", path: "/events", description: "Upcoming Growth Circuit events." },
      {
        title: "NYC Marketing Events This Week",
        path: "/this-week",
        description: "This week's curated NYC and online marketing events from the latest Growth Circuit newsletter.",
      },
      {
        title: "Show & Tell",
        path: "/show-and-tell",
        description: "Casual remote Friday demos where marketing engineers share 5-minute AI builds and works in progress.",
      },
    ]),
    ...section("Newsletter", [
      { title: "Newsletter archive", path: "/newsletter", description: NEWSLETTER_DESCRIPTION },
      ...input.newsletters.slice(0, LLMS_RECENT_NEWSLETTERS),
    ]),
    ...section("Blog", input.posts.slice(0, LLMS_RECENT_POSTS)),
    ...(input.questions.length ? section("Questions", [{ title: "All questions", path: "/q", description: QUESTIONS_DESCRIPTION }, ...input.questions]) : []),
    ...section("People", [{ title: "People", path: "/people", description: PEOPLE_DESCRIPTION }]),
    ...section("Ship or Skip", [{ title: "Ship or Skip", path: "/ship-or-skip", description: SHIP_OR_SKIP_DESCRIPTION }]),
    ...section("Jobs", [
      {
        title: "Marketing Engineering Jobs",
        path: "/jobs",
        description: "Curated Marketing Engineer, GTM Engineer, and Growth Engineer openings and salary ranges from Growth Circuit.",
      },
      ...input.jobs,
    ]),
    ...section("RSS", [{ title: "Blog RSS", path: "/blog/rss.xml", description: "The Growth Circuit blog feed." }]),
  ];

  const body = `${lines.join("\n").replace(/\n+$/, "\n")}`;
  if (body.includes("—")) throw new Error("llms.txt contains an em dash.");
  return body.endsWith("\n") ? body : `${body}\n`;
}

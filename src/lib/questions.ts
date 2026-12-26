import { formatBlogDate, resolveAuthors } from "@/lib/blog";
import { urlKey, type FeedQuestion, type LiveContent, type LiveSource } from "@/lib/forum-research/contract";
import type { Question } from "@/lib/question-schema";

const siteUrl = import.meta.env.PUBLIC_SITE_URL || "https://growthcircuit.club";

/** Filenames are permanent URLs: two to five lowercase words. */
export function assertQuestionSlug(slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+){1,4}$/.test(slug)) {
    throw new Error(`Question slug "${slug}" must be two to five lowercase words joined by hyphens.`);
  }
  return slug;
}

/** Keeps the last three words together so no line ends on a stray word or two. */
export function splitEnding(value: string) {
  const words = value.split(" ");
  return words.length > 5 ? [`${words.slice(0, -3).join(" ")} `, words.slice(-3).join(" ")] : [value, ""];
}

export const externalLink = (url: string) => (url.startsWith("/") ? {} : { target: "_blank", rel: "noopener noreferrer" });

export function questionPath(slug: string) {
  return `/q/${slug}`;
}

type Entry = Question["entries"][number];
type FoundEntry = Entry & {
  /** Sent in by Grok Bot. `reviewed` is false until a person checks it. */
  found?: { reviewed: boolean; undated: boolean };
};
/** Sent through the form on the page, and published by Nick or Lucy. */
type ReplyEntry = { kind: "reply"; id: string; name: string; linkedin: string; date: string; body: string };
export type PageEntry = FoundEntry | ReplyEntry;

const clean = (value: string) => value.replace(/\s*\u2014\s*/g, ", ").trim();

/** The question with live sources and replies from the research inbox added. */
export function withLiveContent(slug: string, data: Question, live: LiveContent) {
  const known = new Set(toFeedQuestion(slug, data).known_urls.map(urlKey));
  const replies = live.replies.filter((reply) => reply.question_slug === slug);
  const mine = live.sources.filter((source) => source.question_slug === slug && !known.has(urlKey(source.url)));
  const toEntry = (source: LiveSource): PageEntry => ({
    kind: "news",
    title: clean(source.title),
    date: source.published_at ?? source.added,
    body: clean(source.summary),
    why: clean(source.why),
    source: { label: source.author ? `From ${clean(source.author)}` : new URL(source.url).hostname.replace(/^www\./, ""), url: source.url },
    found: { reviewed: source.reviewed, undated: !source.published_at },
  });
  const newest = (a: PageEntry, b: PageEntry) => b.date.localeCompare(a.date);
  const isBuild = (source: LiveSource) => Boolean(data.builders) && source.effect === "builds";
  return {
    ...data,
    entries: [...(data.entries as PageEntry[]), ...mine.filter((source) => !isBuild(source)).map(toEntry),
      ...replies.map(({ id, name, linkedin, date, text }): ReplyEntry => ({ kind: "reply", id, name, linkedin, date, body: text }))].sort(newest),
    builds: mine.filter(isBuild).map(toEntry).sort(newest),
    /** When anything on the page last changed. `updatedDate` is only about the answer. */
    pageUpdated: [data.updatedDate, ...[...mine, ...replies].map((item) => item.added)].sort().at(-1)!,
  };
}
/** The whole short answer as plain text, for structured data and agents. */
export const answerText = (data: Pick<Question, "headline" | "answer">) => `${data.headline}. ${data.answer.join(" ")}`;

/** Questions that use a page on this site as a source, so that page can link back. */
export function questionsCiting(page: string, questions: Array<{ id: string; data: Question }>) {
  const uses = (url: string) => url === page || url.startsWith(`${page}#`) || url.startsWith(`${page}/`);
  return questions
    .filter(({ data }) => [...data.entries, ...data.followUps, ...(data.table ? [data.table] : [])].some((item) => uses(item.source.url)))
    .map(({ id, data }) => ({ id, question: data.question }));
}

export type PageQuestion = ReturnType<typeof withLiveContent>;

export function toFeedQuestion(slug: string, data: Question): FeedQuestion {
  const absolute = (url: string) => new URL(url, siteUrl).toString();
  const entries = data.entries.map((item) => ({
    kind: item.kind,
    date: item.date,
    author: item.kind === "member" ? resolveAuthors([item.author])[0].name : null,
    text: item.kind === "member" ? `${item.title}. ${item.body}` : `${item.title}. ${item.body} ${item.why}`,
    source_url: absolute(item.source.url),
  }));
  return {
    slug,
    title: data.question,
    topic: data.topic,
    url: absolute(questionPath(slug)),
    short_answer: answerText(data),
    answer_updated_at: data.updatedDate,
    entries,
    known_urls: [...new Set([...entries.map((item) => item.source_url), ...data.followUps.map((item) => absolute(item.source.url)), ...(data.table ? [absolute(data.table.source.url)] : [])])],
    ...(data.trackedPrompts?.length && { tracked_prompts: data.trackedPrompts }),
    ...(data.research?.lookingFor && { looking_for: data.research.lookingFor }),
    ...(data.research?.topicMeans && { topic_means: data.research.topicMeans }),
    ...(data.builders && { collects_builds: true }),
    ...(data.research?.autoPublish && { auto_publish: true }),
  };
}

export const entryDate = (item: PageEntry) => `${item.kind !== "reply" && item.found?.undated ? "Added " : ""}${formatBlogDate(item.date)}`;

/** Plain text copy of the page for agents, served at `/q/<slug>.md`. */
export function renderQuestionMarkdown(slug: string, data: PageQuestion) {
  const link = (source: { label: string; url: string }) => `[${source.label}](${new URL(source.url, siteUrl)})`;
  const row = (cells: string[]) => `| ${cells.map((cell) => cell.replaceAll("|", "\\|")).join(" | ")} |`;
  const lines = [
    `# ${data.question}`,
    "",
    `Page: ${new URL(questionPath(slug), siteUrl)}`,
    `Topic: ${data.topic}`,
    `Published: ${data.publishDate}`,
    `Updated: ${data.pageUpdated}`,
    "",
    `## Short answer: ${data.headline}`,
    "",
    ...data.answer.flatMap((paragraph) => [paragraph, ""]),
  ];
  if (data.watching) lines.push(`What could change this: ${data.watching}`, "");
  if (data.table) {
    const { title, caption, columns, rows, source } = data.table;
    lines.push(`## ${title}`, "", caption, "", row(columns), row(columns.map(() => "---")), ...rows.map(row), "", `Source: ${link(source)}`, "");
  }
  const addEntry = (item: PageEntry) => {
    if (item.kind === "reply") {
      // Quoted, so nothing a visitor typed reads as part of our page.
      lines.push(`### ${item.name} replied`, "", `${formatBlogDate(item.date)}. ${item.linkedin}`, "", ...item.body.split("\n").map((line) => `> ${line}`.trimEnd()), "");
      return;
    }
    if (item.kind === "member") {
      const [author] = resolveAuthors([item.author]);
      lines.push(`### ${item.title}`, "", `${author.name}, ${author.role}. ${formatBlogDate(item.date)}${item.firsthand ? ". First-hand." : ""}`, "", item.body);
    } else {
      lines.push(`### ${item.title}`, "", entryDate(item), "", item.body, "", item.why);
      if (item.found && !item.found.reviewed) lines.push("", "Found by Grok Bot. Not reviewed yet.");
    }
    lines.push("", `Source: ${link(item.source)}`, "");
  };
  lines.push("## The conversation", "");
  data.entries.forEach(addEntry);
  for (const item of data.followUps) lines.push(`## ${item.question}`, "", item.answer, "", `Source: ${link(item.source)}`, "");
  if (data.builders && data.builds.length) {
    lines.push(`## ${data.builders}`, "");
    data.builds.forEach(addEntry);
  }
  lines.push("## Answer history", "", ...data.history.map((item) => `- ${item.date}: ${item.change}`), "");
  return lines.join("\n");
}

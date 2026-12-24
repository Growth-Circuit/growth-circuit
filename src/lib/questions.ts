import { formatBlogDate, resolveAuthors } from "@/lib/blog";
import type { FeedQuestion } from "@/lib/forum-research/contract";
import type { Question } from "@/lib/question-schema";

const siteUrl = import.meta.env.PUBLIC_SITE_URL || "https://growthcircuit.club";

/** Filenames are permanent URLs: two to five lowercase words. */
export function assertQuestionSlug(slug: string) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+){1,4}$/.test(slug)) {
    throw new Error(`Question slug "${slug}" must be two to five lowercase words joined by hyphens.`);
  }
  return slug;
}

export function questionPath(slug: string) {
  return `/q/${slug}`;
}

export function toFeedQuestion(slug: string, data: Question): FeedQuestion {
  const absolute = (url: string) => new URL(url, siteUrl).toString();
  const entries = data.entries.map((item) => ({
    kind: item.kind,
    date: item.date,
    author: item.kind === "member" ? resolveAuthors([item.author])[0].name : null,
    text: item.kind === "member" ? item.body : `${item.title}. ${item.body} ${item.why}`,
    source_url: absolute(item.source.url),
  }));
  return {
    slug,
    title: data.question,
    topic: data.topic,
    url: absolute(questionPath(slug)),
    short_answer: data.answer.join(" "),
    answer_updated_at: data.updatedDate,
    entries,
    known_urls: [...new Set([...entries.map((item) => item.source_url), ...(data.table ? [absolute(data.table.source.url)] : [])])],
  };
}

/** Plain text copy of the page for agents, served at `/q/<slug>.md`. */
export function renderQuestionMarkdown(slug: string, data: Question) {
  const link = (source: { label: string; url: string }) => `[${source.label}](${new URL(source.url, siteUrl)})`;
  const row = (cells: string[]) => `| ${cells.map((cell) => cell.replaceAll("|", "\\|")).join(" | ")} |`;
  const lines = [
    `# ${data.question}`,
    "",
    `Page: ${new URL(questionPath(slug), siteUrl)}`,
    `Topic: ${data.topic}`,
    `Published: ${data.publishDate}`,
    `Updated: ${data.updatedDate}`,
    "",
    "## Short answer",
    "",
    ...data.answer.flatMap((paragraph) => [paragraph, ""]),
  ];
  if (data.watching) lines.push(`What could change this: ${data.watching}`, "");
  if (data.table) {
    const { title, caption, columns, rows, source } = data.table;
    lines.push(`## ${title}`, "", caption, "", row(columns), row(columns.map(() => "---")), ...rows.map(row), "", `Source: ${link(source)}`, "");
  }
  lines.push("## The conversation", "");
  for (const item of data.entries) {
    if (item.kind === "member") {
      const [author] = resolveAuthors([item.author]);
      lines.push(`### ${author.name}, ${author.role}`, "", `${formatBlogDate(item.date)}${item.firsthand ? ". Tested it." : ""}`, "", item.body);
    } else {
      lines.push(`### News: ${item.title}`, "", formatBlogDate(item.date), "", item.body, "", item.why);
    }
    lines.push("", `Source: ${link(item.source)}`, "");
  }
  lines.push("## Answer history", "", ...data.history.map((item) => `- ${item.date}: ${item.change}`), "");
  return lines.join("\n");
}

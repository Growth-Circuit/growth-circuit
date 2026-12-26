import { urlKey, type FeedQuestion, type LiveContent } from "./contract";
import type { ForumResearch } from "./store";

export type ForumBindings = { ASSETS?: Fetcher; FORUM_RESEARCH?: DurableObjectNamespace<ForumResearch> };

export async function loadQuestions(env: ForumBindings): Promise<FeedQuestion[]> {
  const response = await env.ASSETS?.fetch(new Request("https://growthcircuit.club/q/index.json"));
  if (!response?.ok) throw new Error("QUESTION_FEED_UNAVAILABLE");
  return ((await response.json()) as { questions: FeedQuestion[] }).questions;
}

export function forumResearch(env: ForumBindings) {
  if (!env.FORUM_RESEARCH) throw new Error("FORUM_RESEARCH_UNAVAILABLE");
  return env.FORUM_RESEARCH.get(env.FORUM_RESEARCH.idFromName("forum"));
}

const LIVE_TTL = 20_000;
let liveCache: { at: number; content: LiveContent } | undefined;

/** Sources and replies that are live on question pages. If the store is down, pages use the last copy, or none. */
export async function liveContent(env: ForumBindings): Promise<LiveContent> {
  if (liveCache && Date.now() - liveCache.at < LIVE_TTL) return liveCache.content;
  try {
    const research = forumResearch(env);
    const [sources, replies] = await Promise.all([research.live(), research.liveReplies()]);
    liveCache = { at: Date.now(), content: { sources, replies } };
  } catch (error) {
    console.error(JSON.stringify({ event: "forum_live_sources_failed", error: error instanceof Error ? error.message : "unknown" }));
    return liveCache?.content ?? { sources: [], replies: [] };
  }
  return liveCache.content;
}

/** Adds live sources and replies to the feed, and leaves out settings that are only for us. */
export function publicFeed(questions: FeedQuestion[], live: LiveContent): FeedQuestion[] {
  return questions.map(({ auto_publish: _private, ...question }) => {
    const known = new Set(question.known_urls.map(urlKey));
    const added = live.sources.filter((source) => source.question_slug === question.slug && !known.has(urlKey(source.url)));
    return {
      ...question,
      entries: [
        ...question.entries,
        ...added.map((source) => ({
          kind: "news" as const,
          date: source.published_at ?? source.added,
          author: source.author,
          text: `${source.title}. ${source.summary} ${source.why}`,
          source_url: source.url,
        })),
        ...live.replies.filter((reply) => reply.question_slug === question.slug).map((reply) => ({
          kind: "member" as const,
          date: reply.date,
          author: reply.name,
          text: reply.text,
          source_url: `${question.url}#${reply.id}`,
        })),
      ].sort((a, b) => b.date.localeCompare(a.date)),
      known_urls: [...question.known_urls, ...added.map((source) => source.url)],
    };
  });
}

/** `/q/index.json` with live sources and replies. */
export async function questionFeedResponse(env: ForumBindings) {
  const questions = await loadQuestions(env);
  return Response.json({ questions: publicFeed(questions, await liveContent(env)) }, { headers: { "Cache-Control": "public, max-age=60" } });
}

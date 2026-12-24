import { urlKey, type FeedQuestion } from "./contract";
import { forumResearch, loadQuestions, type ForumBindings } from "./feed";

export type InboxData = Awaited<ReturnType<typeof loadInbox>>;

export async function loadInbox(env: ForumBindings & { FORUM_RESEARCH_MCP_KEY?: string }) {
  const [questions, inbox] = await Promise.all([loadQuestions(env), forumResearch(env).inbox()]);
  const live = new Map(questions.map((question: FeedQuestion) => [question.slug, new Set(question.known_urls.map(urlKey))]));
  return {
    ...inbox,
    // A kept source leaves the list once its link is on the live page.
    kept: inbox.kept.filter((source) => !(source.question_slug && live.get(source.question_slug)?.has(urlKey(source.url)))),
    connectorReady: (env.FORUM_RESEARCH_MCP_KEY?.trim().length ?? 0) >= 32,
    questions: questions.map(({ slug, title }) => ({ slug, title })),
  };
}

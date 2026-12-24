import { forumResearch, loadQuestions, type ForumBindings } from "./feed";

export type InboxData = Awaited<ReturnType<typeof loadInbox>>;

export async function loadInbox(env: ForumBindings & { FORUM_RESEARCH_MCP_KEY?: string; JEV_API_KEY?: string }) {
  const [questions, { switches, ...inbox }] = await Promise.all([loadQuestions(env), forumResearch(env).inbox()]);
  return {
    ...inbox,
    connectorReady: (env.FORUM_RESEARCH_MCP_KEY?.trim().length ?? 0) >= 32,
    graderReady: Boolean(env.JEV_API_KEY?.trim()),
    questions: questions.map(({ slug, title, auto_publish }) => ({ slug, title, autoPublish: switches[slug] ?? auto_publish ?? false })),
  };
}

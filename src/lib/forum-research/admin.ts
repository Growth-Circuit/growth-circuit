import { nickCrm, type NickCrmBindings } from "../nick-crm";
import { forumResearch, loadQuestions, type ForumBindings } from "./feed";
import type { ReplyRow } from "./contract";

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

/** Ties a published reply to its person in the CRM, and adds them if they're new. */
export async function saveReplyPerson(reply: Pick<ReplyRow, "name" | "linkedin" | "person">, env: ForumBindings & NickCrmBindings) {
  if (reply.person) return true;
  try {
    await forumResearch(env).linkPerson(reply.linkedin, await nickCrm(env).add(reply.name, reply.linkedin));
    return true;
  } catch (error) {
    console.error(JSON.stringify({ event: "forum_reply_person_failed", error: error instanceof Error ? error.message : "unknown" }));
    return false;
  }
}

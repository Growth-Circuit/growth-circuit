import { addPersonByLinkedIn, type NotionRuntimeEnv } from "../notion-server";
import { toReplyPerson } from "../question-replies";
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

/** Ties a published reply to its person in the CRM, and adds them for enrichment if they're new. */
export async function saveReplyPerson(reply: Pick<ReplyRow, "name" | "linkedin" | "person">, env: ForumBindings & NotionRuntimeEnv) {
  if (reply.person?.name) return true;
  try {
    await forumResearch(env).linkPerson(reply.linkedin, toReplyPerson(await addPersonByLinkedIn(reply.name, reply.linkedin, env)));
    return true;
  } catch (error) {
    console.error(JSON.stringify({ event: "forum_reply_person_failed", error: error instanceof Error ? error.message : "unknown" }));
    return false;
  }
}

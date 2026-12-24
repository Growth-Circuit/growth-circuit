import type { FeedQuestion } from "./contract";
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

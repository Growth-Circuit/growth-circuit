import type { FeedQuestion, SourceInput } from "./contract";
import { gradeSource, type Grade, type GraderEnv } from "./grade";
import { checkPage } from "./verify";

export type SourceCheck = {
  /** Why the page or quote couldn't be confirmed, or null. */
  problem: string | null;
  grade: Grade | null;
};

/** Opens every source, looks for its quote and has Jev grade it. */
export async function checkSources(question: FeedQuestion, sources: SourceInput[], env: GraderEnv): Promise<Record<string, SourceCheck>> {
  return Object.fromEntries(await Promise.all(sources.map(async (source) => {
    const { problem, excerpt } = await checkPage(source);
    return [source.url, { problem, grade: await gradeSource(question, source, excerpt, env) }] as const;
  })));
}

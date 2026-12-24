import type { FeedQuestion, SourceInput } from "./contract";

export type GraderEnv = { JEV_API_KEY?: string };
export type Grade = {
  /** How sure Jev is that each check passes, from 0 to 1. */
  scores: Record<string, number>;
  /** What it failed on, in plain words. Empty means it passed. */
  failed: string[];
};

/** Jev has to be at least this sure. */
export const PASS = 0.8;

const RELEVANT = {
  builds: {
    instructions: "Does `page` describe a specific, working thing that uses a tool from `topic`?",
    criteria: {
      true: "`page` names a concrete tool, workflow, product feature or experiment that exists today, and something that fits `topic` does part of the work in it.",
      false: "Opinions, predictions, tips, news, a list of ideas, a plan that isn't built yet, or something built only with tools that don't fit `topic`.",
    },
  },
  evidence: {
    instructions: "Does `page` give specific evidence about `topic` that would help someone decide on `question`?",
    criteria: {
      true: "`page` is about `topic` and reports a price, limit, speed, accuracy result, test or concrete experience someone could use to decide.",
      false: "`page` is about a different kind of tool that doesn't fit `topic`, or it gives an opinion with nothing behind it.",
    },
  },
} as const;

const SHARED = {
  own_work: {
    instructions: "Is the author of `page` describing work they or their own team did?",
    criteria: {
      true: "The author did the building, testing or measuring. First-person words like \"I built\", \"we ran\", \"our team\" or \"my site\" are clear signs.",
      false: "The author is repeating, summarizing or reacting to work someone else did, or it isn't clear who did it.",
    },
  },
  contradicts: {
    instructions: "Does `summary` contain a number or fact that is wrong or missing according to `page`? `page` was written by `author`, so using that name in `summary` is correct.",
    criteria: {
      true: "`summary` gives a different number than `page`, adds a result `page` never mentions, or claims clearly more than `page` does.",
      false: "`summary` restates what `page` says in other words. Leaving details out is fine, and so is naming the author.",
    },
  },
  ad: {
    instructions: "Is `page` marketing?",
    criteria: {
      true: "`page` is written by the company that makes the tool in `topic`, or its main purpose is to get the reader to buy, sign up or book a call.",
      false: "`page` is someone sharing what they built, tested or learned. Mentioning their own project, or linking to code, is fine.",
    },
  },
};

/** For these, yes is bad. */
const NO_IS_GOOD = new Set(["contradicts", "ad"]);

const FAILED: Record<string, string> = {
  builds: "it may not show a real build",
  evidence: "it may not help answer the question",
  own_work: "it may not be the author's own work",
  contradicts: "the summary may not match the page",
  ad: "it reads like an ad",
};

/** What each score means, for the inbox. */
export const CHECKS: Record<string, string> = {
  builds: "Real build",
  evidence: "Useful evidence",
  own_work: "Their own work",
  contradicts: "Summary matches",
  ad: "Not an ad",
};

/** Asks Jev whether a source is good enough. Returns null when there's no key or no answer. */
export async function gradeSource(question: Pick<FeedQuestion, "title" | "topic" | "topic_means">, source: SourceInput, page: string | null, env: GraderEnv): Promise<Grade | null> {
  const key = env.JEV_API_KEY?.trim();
  if (!key || !page) return null;
  const relevant = source.effect === "builds" ? "builds" : "evidence";
  const questions = { [relevant]: RELEVANT[relevant], ...SHARED };
  try {
    const response = await fetch("https://api.typesafe.ai/v1/systemone", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "jev-latest",
        state: {
          question: question.title,
          topic: question.topic_means ? `${question.topic}: ${question.topic_means}` : question.topic,
          author: source.author ?? "Unknown",
          page: `${source.title}\n\n${page}`,
          summary: source.summary,
        },
        questions: Object.fromEntries(Object.entries(questions).map(([name, value]) => [name, { type: "noul", ...value }])),
      }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const { answers } = (await response.json()) as { answers: Record<string, { noul?: unknown }> };
    const scores: Record<string, number> = {};
    for (const name of Object.keys(questions)) {
      const score = answers?.[name]?.noul;
      if (typeof score !== "number" || !(score >= 0 && score <= 1)) throw new Error(`no answer for ${name}`);
      scores[name] = Math.round((NO_IS_GOOD.has(name) ? 1 - score : score) * 100) / 100;
    }
    return { scores, failed: Object.keys(scores).filter((name) => scores[name] < PASS).map((name) => FAILED[name]) };
  } catch (error) {
    console.warn(JSON.stringify({ event: "forum_grade_failed", error: error instanceof Error ? error.message : "unknown" }));
    return null;
  }
}

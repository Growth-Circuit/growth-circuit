import type { APIRoute } from "astro";
import { getCollection } from "astro:content";
import { toFeedQuestion } from "@/lib/questions";

export const prerender = true;

/** Every question and its conversation in one file, for agents and the research inbox. */
export const GET: APIRoute = async () =>
  Response.json({ questions: (await getCollection("questions")).map((entry) => toFeedQuestion(entry.id, entry.data)) });

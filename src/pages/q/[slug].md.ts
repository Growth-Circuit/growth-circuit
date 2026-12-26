import type { APIRoute } from "astro";
import { getEntry } from "astro:content";
import { env } from "cloudflare:workers";
import { liveContent, type ForumBindings } from "@/lib/forum-research/feed";
import { renderQuestionMarkdown, withLiveContent } from "@/lib/questions";

export const prerender = false;

export const GET: APIRoute = async ({ params }) => {
  const entry = await getEntry("questions", params.slug ?? "");
  if (!entry) return new Response("Not found", { status: 404 });
  const live = await liveContent(env as unknown as ForumBindings);
  return new Response(renderQuestionMarkdown(entry.id, withLiveContent(entry.id, entry.data, live)), {
    headers: { "Content-Type": "text/markdown; charset=utf-8", "Cache-Control": "public, max-age=60" },
  });
};

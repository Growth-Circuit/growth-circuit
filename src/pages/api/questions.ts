import type { APIRoute } from "astro";
import { env as cloudflareEnv } from "cloudflare:workers";
import { forumResearch, loadQuestions, type ForumBindings } from "@/lib/forum-research/feed";
import { newsletterJson as json, smallJson } from "@/lib/newsletter";
import { findPersonByLinkedIn } from "@/lib/notion-server";
import { parseReply, toReplyPerson, type ReplyInput } from "@/lib/question-replies";

export const prerender = false;

const env = cloudflareEnv as unknown as Env & ForumBindings;
/** Room for a full reply in any language. */
const MAX_BODY = 8192;

async function findPerson(linkedin: string) {
  try {
    const person = await findPersonByLinkedIn(linkedin, env);
    return person && toReplyPerson(person);
  } catch {
    // Not worth losing a reply over. We look again when it's published.
    return null;
  }
}

async function tellNick(reply: ReplyInput, title: string | null) {
  try {
    await env.EMAIL.send({
      from: { email: "auth@growthcircuit.club", name: "Growth Circuit" },
      to: "nick@growthcircuit.club",
      subject: title ? `New reply from ${reply.name}` : `New question from ${reply.name}`,
      text: `${title ? `On: ${title}\n\n` : ""}${reply.text}\n\n${reply.name}\n${reply.linkedin}\n\nReview it: https://growthcircuit.club/admin/research`,
    });
  } catch (error) {
    console.error(JSON.stringify({ event: "question_reply_email_failed", error: error instanceof Error ? error.message : "unknown" }));
  }
}

/** Takes a reply to a question, or a new question when there's no slug. Nothing goes live until Nick or Lucy publishes it. */
export const POST: APIRoute = async ({ request, url }) => {
  if (request.headers.get("origin") !== url.origin) return json({ error: "Please use the form on this website." }, 403);
  let body: Record<string, unknown>;
  try { body = await smallJson(request, MAX_BODY); } catch { return json({ error: "That didn't send. Refresh the page and try again." }, 400); }
  if (body.website) return json({ ok: true });
  const reply = parseReply(body);
  if ("error" in reply) return json(reply, 422);

  try {
    const ip = request.headers.get("cf-connecting-ip") || "local";
    const rate = await env.CRM_PERSON_LOCK.getByName(`question-ip:${ip}`).fetch("https://crm.internal/newsletter/rate", { method: "POST", body: "{}" });
    if (!rate.ok) return json({ error: "That's a lot in one go. Please try again in an hour." }, 429);

    const question = reply.slug === null ? null : (await loadQuestions(env)).find((item) => item.slug === reply.slug);
    if (question === undefined) return json({ error: "We can't find that question. Refresh the page and try again." }, 404);
    const { slug, ...rest } = reply;
    const result = await forumResearch(env).addReply({ ...rest, question_slug: slug, person: await findPerson(reply.linkedin) });
    if (result === "full") return json({ error: "We're catching up on replies. Please try again tomorrow." }, 503);
    if (result === "added") await tellNick(reply, question?.title ?? null);
    return json({ ok: true });
  } catch (error) {
    console.error(JSON.stringify({ event: "question_reply_failed", error: error instanceof Error ? error.message : "unknown" }));
    return json({ error: "That didn't send. Please try again shortly." }, 503);
  }
};

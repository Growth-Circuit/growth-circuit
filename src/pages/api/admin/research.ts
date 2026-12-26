import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { z } from "astro/zod";
import { loadInbox, saveReplyPerson } from "@/lib/forum-research/admin";
import { forumResearch, loadQuestions, type ForumBindings } from "@/lib/forum-research/feed";
import type { NotionRuntimeEnv } from "@/lib/notion-server";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("decide"),
    id: z.string().max(80),
    state: z.enum(["pending", "auto", "kept", "dropped", "done"]),
    reason: z.string().trim().max(500).optional(),
  }),
  z.object({
    action: z.literal("publish_all"),
    items: z.array(z.object({ id: z.string().max(80), reason: z.string().trim().max(500).optional() })).min(1).max(100),
  }),
  z.object({ action: z.literal("unpublish_all"), ids: z.array(z.string().max(80)).min(1).max(100) }),
  z.object({ action: z.literal("ask"), slug: z.string().max(120), request: z.string().trim().min(1).max(1000) }),
  z.object({ action: z.literal("retry"), id: z.string().max(80) }),
  z.object({ action: z.literal("auto"), slug: z.string().max(120), on: z.boolean() }),
  z.object({ action: z.literal("answer"), id: z.string().max(80), answer: z.string().trim().min(1).max(1000) }),
  z.object({ action: z.enum(["again", "close"]), id: z.string().max(80) }),
  z.object({ action: z.literal("reply"), id: z.string().max(80), state: z.enum(["pending", "live", "dropped", "done"]) }),
  z.object({ action: z.literal("add_person"), id: z.string().max(80) }),
  z.object({ action: z.literal("test") }),
]);

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** The middleware checks the Cloudflare Access login, CSRF token and origin before this runs. */
export const POST: APIRoute = async ({ request, locals }) => {
  const admin = locals.researchAdmin;
  if (!admin) return fail("Not found", 404);

  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("That didn't look right. Refresh the page and try again.", 400);

  const bindings = env as unknown as ForumBindings & NotionRuntimeEnv & { FORUM_RESEARCH_MCP_KEY?: string; JEV_API_KEY?: string };
  const research = forumResearch(bindings);
  const input = parsed.data;
  if (input.action === "decide") {
    if (!await research.decide(input.id, input.state, input.reason || null, admin)) return fail("That source is gone. Refresh the page.", 404);
  } else if (input.action === "publish_all") {
    await research.publishAll(input.items, admin);
  } else if (input.action === "unpublish_all") {
    await research.unpublishAll(input.ids);
  } else if (input.action === "reply") {
    const reply = await research.reply(input.id);
    if (!reply) return fail("That reply is gone. Refresh the page.", 404);
    const question = reply.question_slug ? (await loadQuestions(bindings)).find((item) => item.slug === reply.question_slug) : undefined;
    await research.decideReply(input.id, input.state, admin, question);
    // The reply is live either way. The inbox offers another try if this fails.
    if (input.state === "live") await saveReplyPerson(reply, bindings);
  } else if (input.action === "add_person") {
    const reply = await research.reply(input.id);
    if (!reply) return fail("That reply is gone. Refresh the page.", 404);
    if (!await saveReplyPerson(reply, bindings)) return fail("Notion didn't answer. Try again in a minute.", 502);
  } else if (input.action === "ask") {
    const question = (await loadQuestions(bindings)).find((item) => item.slug === input.slug);
    if (!question) return fail("That question isn't live yet.", 404);
    await research.requestResearch(question, input.request);
  } else if (input.action === "auto") {
    if (!(await loadQuestions(bindings)).some((item) => item.slug === input.slug)) return fail("That question isn't live yet.", 404);
    await research.setAutoPublish(input.slug, input.on);
  } else if (input.action === "retry") {
    await research.retryPing(input.id);
  } else if (input.action === "answer") {
    if (!await research.answer(input.id, input.answer, admin)) return fail("That request isn't waiting for an answer anymore. Refresh the page.", 409);
  } else if (input.action === "again" || input.action === "close") {
    if (!await research.settle(input.id, input.action)) return fail("That request already moved on. Refresh the page.", 409);
  } else {
    await research.sendTest();
  }
  return Response.json(await loadInbox(bindings));
};

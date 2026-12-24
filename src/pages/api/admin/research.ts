import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { z } from "astro/zod";
import { loadInbox } from "@/lib/forum-research/admin";
import { forumResearch, loadQuestions, type ForumBindings } from "@/lib/forum-research/feed";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("decide"),
    id: z.string().max(80),
    state: z.enum(["pending", "kept", "dropped", "done"]),
    reason: z.string().trim().max(500).optional(),
  }),
  z.object({ action: z.literal("ask"), slug: z.string().max(120), request: z.string().trim().min(1).max(1000) }),
  z.object({ action: z.literal("retry"), id: z.string().max(80) }),
  z.object({ action: z.literal("test") }),
]);

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** The middleware checks the CSRF token and origin before this runs. */
export const POST: APIRoute = async ({ request, locals }) => {
  const { role, user } = locals.communityIdentity;
  if (!user) return fail("Your sign-in expired. Refresh the page to sign in again.", 401);
  if (role !== "admin") return fail("Not found", 404);

  const parsed = actionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return fail("That didn't look right. Refresh the page and try again.", 400);

  const bindings = env as unknown as ForumBindings & { FORUM_RESEARCH_MCP_KEY?: string };
  const research = forumResearch(bindings);
  const input = parsed.data;
  if (input.action === "decide") {
    if (!await research.decide(input.id, input.state, input.reason || null, user.id)) return fail("That source is gone. Refresh the page.", 404);
  } else if (input.action === "ask") {
    const question = (await loadQuestions(bindings)).find((item) => item.slug === input.slug);
    if (!question) return fail("That question isn't live yet.", 404);
    await research.requestResearch(question, input.request);
  } else if (input.action === "retry") {
    await research.retryPing(input.id);
  } else {
    await research.sendTest();
  }
  return Response.json(await loadInbox(bindings));
};

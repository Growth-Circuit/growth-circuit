import { contentSecurityPolicy } from "@/lib/content-security-policy";
import { handle } from "@astrojs/cloudflare/handler";
import {
  notifyBuzzOfSubmission,
  type BuzzDeliveryResult,
  type BuzzSubmissionNotification,
} from "@/lib/buzz-server";
import { handleSupabaseAuthEmailHook } from "@/lib/auth-email-hook";
import {
  isCrmSyncEnabled,
  isCrmSyncMessage,
  reconcileCrmPeople,
  syncCrmPerson,
} from "@/lib/crm-sync";
import { forumResearch, loadQuestions, questionFeedResponse } from "@/lib/forum-research/feed";
import { handleNotionWebhook } from "@/lib/notion-webhook";
import { isPrivateAnalyticsPath, isStaticAssetPath, sendProfoundAnalytics } from "@/lib/profound-agent-analytics";
import { getCanonicalNoTrailingSlashUrl } from "@/lib/canonical-url";

export { CrmPersonLock } from "@/lib/crm-person-lock";
export { ForumResearch } from "@/lib/forum-research/store";

const DELIVERY_TTL_SECONDS = 60 * 60 * 24 * 90;
const DEAD_LETTER_QUEUE = "growth-circuit-submission-alerts-dlq";
const CRM_SYNC_QUEUE = "growth-circuit-crm-sync";
const CRM_SYNC_DEAD_LETTER_QUEUE = "growth-circuit-crm-sync-dlq";

/** Assistants fetching a page for someone. Search and training crawlers keep the HTML. */
const ASSISTANTS =
  /duckassistbot|chatgpt-user|gemini-deep-research|perplexity-user|amzn-user|mistralai-user|claude-user|claude-code|codex/i;
const MARKDOWN_PAGES = /^\/(?:(?:blog|q)\/[a-z0-9-]+)?$/;

interface WorkerEnv extends Env {
  PROFOUND_LOG_INGESTION_TOKEN?: string;
  FORUM_RESEARCH_MCP_KEY?: string;
}

function deliveredKey(notionPageId: string) {
  return `delivered:${notionPageId}`;
}

function failureKey(notionPageId: string) {
  return `failure:${notionPageId}`;
}

function isSubmissionNotification(value: unknown): value is BuzzSubmissionNotification {
  if (!value || typeof value !== "object") {
    return false;
  }

  const candidate = value as Partial<BuzzSubmissionNotification>;
  return typeof candidate.notionPageId === "string"
    && candidate.notionPageId.length > 0
    && typeof candidate.notionUrl === "string"
    && candidate.notionUrl.startsWith("https://")
    && typeof candidate.fullName === "string"
    && candidate.fullName.length > 0
    && typeof candidate.applicationType === "string";
}

function retryDelaySeconds(attempts: number) {
  return Math.min(30 * (2 ** Math.max(0, attempts - 1)), 60 * 60);
}

async function recordFailure(
  env: Env,
  submission: BuzzSubmissionNotification,
  result: BuzzDeliveryResult | { delivered: false; reason: "consumer_error" },
  attempts: number,
  deadLettered = false,
) {
  await env.BUZZ_DELIVERY_LEDGER.put(
    failureKey(submission.notionPageId),
    JSON.stringify({
      attempts,
      deadLettered,
      failedAt: new Date().toISOString(),
      result,
      submission,
    }),
    { expirationTtl: DELIVERY_TTL_SECONDS },
  );
}

async function consumeSubmissionAlert(message: Message<unknown>, env: Env) {
  const submission = message.body;

  if (!isSubmissionNotification(submission)) {
    console.error(JSON.stringify({
      event: "buzz_submission_alert_invalid",
      messageId: message.id,
    }));
    message.ack();
    return;
  }

  const alreadyDelivered = await env.BUZZ_DELIVERY_LEDGER.get(deliveredKey(submission.notionPageId));
  if (alreadyDelivered) {
    console.log(JSON.stringify({
      event: "buzz_submission_alert_deduplicated",
      messageId: message.id,
      notionPageId: submission.notionPageId,
    }));
    message.ack();
    return;
  }

  try {
    const result = await notifyBuzzOfSubmission(submission, env);
    if (!result.delivered) {
      await recordFailure(env, submission, result, message.attempts);
      console.error(JSON.stringify({
        event: "buzz_submission_alert_failed",
        attempts: message.attempts,
        messageId: message.id,
        notionPageId: submission.notionPageId,
        reason: result.reason,
        status: result.status,
      }));
      message.retry({ delaySeconds: retryDelaySeconds(message.attempts) });
      return;
    }

    await env.BUZZ_DELIVERY_LEDGER.put(
      deliveredKey(submission.notionPageId),
      new Date().toISOString(),
      { expirationTtl: DELIVERY_TTL_SECONDS },
    );
    await env.BUZZ_DELIVERY_LEDGER.delete(failureKey(submission.notionPageId));
    console.log(JSON.stringify({
      event: "buzz_submission_alert_delivered",
      attempts: message.attempts,
      messageId: message.id,
      notionPageId: submission.notionPageId,
      status: result.status,
    }));
    message.ack();
  } catch {
    await recordFailure(env, submission, { delivered: false, reason: "consumer_error" }, message.attempts);
    console.error(JSON.stringify({
      event: "buzz_submission_alert_consumer_error",
      attempts: message.attempts,
      messageId: message.id,
      notionPageId: submission.notionPageId,
    }));
    message.retry({ delaySeconds: retryDelaySeconds(message.attempts) });
  }
}

async function consumeDeadLetter(message: Message<unknown>, env: Env) {
  const submission = message.body;

  if (isSubmissionNotification(submission)) {
    await recordFailure(
      env,
      submission,
      { delivered: false, reason: "consumer_error" },
      message.attempts,
      true,
    );
    console.error(JSON.stringify({
      event: "buzz_submission_alert_dead_lettered",
      messageId: message.id,
      notionPageId: submission.notionPageId,
    }));
  }

  message.ack();
}

export async function consumeCrmSync(message: Message<unknown>, env: Env) {
  if (!isCrmSyncMessage(message.body)) {
    console.error(JSON.stringify({ event: "crm_sync_invalid", messageId: message.id }));
    message.ack();
    return;
  }

  if (!isCrmSyncEnabled(env)) {
    console.log(JSON.stringify({
      event: "crm_sync_skipped",
      messageId: message.id,
      personId: message.body.personId,
      reason: "disabled",
    }));
    message.ack();
    return;
  }

  try {
    const result = await syncCrmPerson(message.body.personId, env);
    console.log(JSON.stringify({
      event: result.synced ? "crm_sync_completed" : "crm_sync_skipped",
      messageId: message.id,
      personId: message.body.personId,
    }));
    message.ack();
  } catch {
    console.error(JSON.stringify({
      event: "crm_sync_failed",
      attempts: message.attempts,
      messageId: message.id,
      personId: message.body.personId,
    }));
    message.retry({ delaySeconds: retryDelaySeconds(message.attempts) });
  }
}

async function fetchStaticAsset(request: Request, env: WorkerEnv): Promise<Response | null> {
  if (!env.ASSETS) return null;
  const asset = await env.ASSETS.fetch(new Request(request.url, {
    method: request.method,
    headers: request.headers,
    redirect: "manual",
  }));
  // Cloudflare combines matching _headers policies. Set one policy on the
  // prerendered homepage so a second frame-src cannot block the calendar.
  const url = new URL(request.url);
  if (url.pathname === "/" && (asset.ok || asset.status === 304)) {
    const home = new Response(asset.body, asset);
    home.headers.set("Content-Security-Policy", contentSecurityPolicy(url));
    return home;
  }
  if (asset.status !== 404) return asset;
  void asset.body?.cancel().catch(() => {});
  return null;
}

/** The page's own Markdown copy, or null so the caller serves the HTML. */
async function fetchMarkdownPage(request: Request, env: WorkerEnv, ctx: ExecutionContext, url: URL) {
  if (request.method !== "GET" || !MARKDOWN_PAGES.test(url.pathname)) return null;
  const asked = request.headers.get("accept")?.includes("text/markdown");
  if (!asked && !ASSISTANTS.test(request.headers.get("user-agent") ?? "")) return null;

  try {
    const copy = new Request(new URL(url.pathname === "/" ? "/index.md" : `${url.pathname}.md`, url.origin));
    const page = (await fetchStaticAsset(copy, env)) ?? (await handle(copy, env, ctx));
    if (page.status !== 200) return null;
    const response = new Response(page.body, page);
    response.headers.set("Content-Type", "text/markdown; charset=utf-8");
    response.headers.set("Cache-Control", "no-store");
    response.headers.set("Vary", "Accept, User-Agent");
    response.headers.set("Link", `<${url.origin}${url.pathname}>; rel="canonical"`);
    return response;
  } catch (error) {
    console.warn(JSON.stringify({ event: "markdown_page_failed", path: url.pathname, error: error instanceof Error ? error.name : "unknown" }));
    return null;
  }
}

async function serveRequest(
  request: Request,
  env: WorkerEnv,
  ctx: ExecutionContext,
  url: URL,
): Promise<Response> {
  if (url.pathname === "/api/notion/webhook") {
    return handleNotionWebhook(request, env);
  }
  if (url.pathname === "/api/supabase/auth-email-hook") {
    return handleSupabaseAuthEmailHook(request, env);
  }

  if (url.pathname === "/api/forum/mcp") {
    const { handleForumMcp } = await import("@/lib/forum-research/mcp");
    return handleForumMcp(request, env);
  }

  const canonicalUrl = getCanonicalNoTrailingSlashUrl(url, request.method);
  if (canonicalUrl) {
    return new Response(null, {
      status: 301,
      headers: { Location: canonicalUrl.toString() },
    });
  }

  if (url.pathname === "/q/index.json" && request.method === "GET") {
    return questionFeedResponse(env);
  }

  const markdown = await fetchMarkdownPage(request, env, ctx, url);
  if (markdown) return markdown;

  // Keep Cloudflare's asset response, including redirects and conditional requests.
  return (await fetchStaticAsset(request, env)) ?? handle(request, env, ctx);
}

/** Tells Grok Bot about questions and replies that shipped since the last run. */
async function syncForumResearch(env: WorkerEnv) {
  try {
    const created = await forumResearch(env).sync(await loadQuestions(env));
    console.log(JSON.stringify({ event: "forum_research_synced", created }));
  } catch (error) {
    console.error(JSON.stringify({ event: "forum_research_sync_failed", error: error instanceof Error ? error.message : "unknown" }));
  }
}

export default {
  async fetch(request: Request, env, ctx) {
    const url = new URL(request.url);
    const privatePath = isPrivateAnalyticsPath(url.pathname);
    const staticAsset = isStaticAssetPath(url.pathname);
    const response = await serveRequest(request, env, ctx, url);
    const token = env.PROFOUND_LOG_INGESTION_TOKEN;
    if (
      token &&
      (url.hostname === "growthcircuit.club" || url.hostname === "www.growthcircuit.club") &&
      !privatePath &&
      !staticAsset &&
      response.status !== 101 &&
      !request.headers.has("authorization") &&
      !request.headers.has("x-concierge-request")
    ) {
      ctx.waitUntil(sendProfoundAnalytics(request, url, response, token).catch(() => {
        console.warn(JSON.stringify({ event: "profound_analytics_ingestion_failed" }));
      }));
    }
    return response;
  },

  async queue(batch, env) {
    for (const message of batch.messages) {
      if (batch.queue === CRM_SYNC_DEAD_LETTER_QUEUE) {
        console.error(JSON.stringify({
          event: "crm_sync_dead_lettered",
          messageId: message.id,
          personId: isCrmSyncMessage(message.body) ? message.body.personId : undefined,
        }));
        message.ack();
      } else if (batch.queue === CRM_SYNC_QUEUE) {
        await consumeCrmSync(message, env);
      } else if (batch.queue === DEAD_LETTER_QUEUE) {
        await consumeDeadLetter(message, env);
      } else {
        await consumeSubmissionAlert(message, env);
      }
    }
  },

  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(syncForumResearch(env));
    if (!isCrmSyncEnabled(env)) {
      console.log(JSON.stringify({ event: "crm_reconciliation_skipped", reason: "disabled" }));
      return;
    }
    ctx.waitUntil(reconcileCrmPeople(env).then((result) => {
      console.log(JSON.stringify({ event: "crm_reconciliation_completed", ...result }));
    }));
  },
} satisfies ExportedHandler<WorkerEnv>;

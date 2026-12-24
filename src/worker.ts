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

const CONCIERGE_ENDPOINT = "https://concierge.tryprofound.com/v1/concierge";
const CONCIERGE_ASSISTANTS =
  /duckassistbot|chatgpt-user|gemini-deep-research|perplexity-user|amzn-user|mistralai-user|claude-user|claude-code|codex/i;
const CONCIERGE_HEADERS = ["user-agent", "accept", "accept-encoding", "accept-language"];
const CONCIERGE_FAILOVER_STATUSES = new Set([400, 401, 403, 500, 502, 503, 504]);
const CONCIERGE_TIMEOUT_MS = 2_000;

interface WorkerEnv extends Env {
  PROFOUND_CONCIERGE_KEY?: string;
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

  // Keep Cloudflare's asset response, including redirects and conditional requests.
  if (url.pathname !== "/") {
    const asset = await fetchStaticAsset(request, env);
    if (asset) return asset;
  }

  const key = env.PROFOUND_CONCIERGE_KEY;
  // Start with the canonical public homepage. Query variants have separate publications.
  if (
    !key ||
    url.hostname !== "growthcircuit.club" ||
    url.pathname !== "/" ||
    url.search ||
    request.method !== "GET" ||
    request.headers.has("x-concierge-request") ||
    request.headers.has("cookie") ||
    request.headers.has("authorization") ||
    !CONCIERGE_ASSISTANTS.test(request.headers.get("user-agent") ?? "")
  ) {
    if (url.pathname === "/") {
      const asset = await fetchStaticAsset(request, env);
      if (asset) return asset;
    }
    return handle(request, env, ctx);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CONCIERGE_TIMEOUT_MS);
  try {
    const headers = new Headers({
      "x-concierge-api-key": key,
      "x-concierge-host": url.hostname,
      "x-concierge-url": url.pathname,
    });
    for (const name of CONCIERGE_HEADERS) {
      const value = request.headers.get(name);
      if (value !== null) headers.set(name, value);
    }

    const upstream = await fetch(CONCIERGE_ENDPOINT, {
      method: "GET",
      headers,
      cache: "no-store",
      redirect: "manual",
      signal: controller.signal,
    });
    if (!CONCIERGE_FAILOVER_STATUSES.has(upstream.status)) {
      const response = new Response(upstream.body, upstream);
      response.headers.set("cache-control", "no-store");
      return response;
    }
    const auth = upstream.headers.get("x-concierge-auth") ?? "";
    console.warn(JSON.stringify({
      event: "profound_render_fallback",
      status: upstream.status,
      auth: /^(missing-key|unknown-key|inactive-key)$/.test(auth) ? auth : undefined,
      profoundReached: upstream.headers.has("x-concierge-request-id"),
      originFallback: upstream.headers.get("x-concierge-failopen") === "1",
    }));
    controller.abort();
  } catch (error) {
    console.warn(JSON.stringify({
      event: "profound_render_fallback",
      reason: controller.signal.aborted ? "timeout" : error instanceof Error ? error.name : "unknown",
    }));
  } finally {
    clearTimeout(timer);
  }

  const origin = (await fetchStaticAsset(request, env)) ?? (await handle(request, env, ctx));
  const response = new Response(origin.body, origin);
  response.headers.set("x-concierge-cdn-failover", "1");
  response.headers.set("cache-control", "no-store");
  return response;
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

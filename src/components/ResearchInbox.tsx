import { useState, type FormEvent } from "react";
import type { InboxData } from "@/lib/forum-research/admin";
import { newsEntryYaml, type Activity, type SourceRow } from "@/lib/forum-research/contract";

const EFFECTS = {
  supports: "Supports the answer",
  challenges: "Challenges the answer",
  changes: "Changes the answer",
  answers: "Adds to the answer",
} as const;
const SOURCE_TYPES = {
  first_hand: "First-hand",
  independent_test: "Independent test",
  vendor: "Vendor's own claim",
  news: "News",
  opinion: "Opinion",
} as const;
const ACTIVITY = {
  "question.created": "New question",
  "reply.created": "New reply",
  "research.requested": "Research request",
  test: "Test ping",
  check: "Daily watch",
} as const;
const RESULTS = { found: "found sources", nothing_found: "found nothing new", failed: "could not finish" } as const;

const day = (value: number | string) =>
  new Date(typeof value === "string" ? `${value}T00:00:00Z` : value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function outcome(item: Activity) {
  if (item.result) return `Grok Bot ${RESULTS[item.result]}`;
  if (item.state === "failed") return `Not delivered. ${item.error ?? ""}`;
  if (item.state === "pending") return item.error ? `${item.error}. Trying again soon` : "Waiting to send";
  return "Sent to Grok Bot";
}

export default function ResearchInbox({ csrfToken, initial }: { csrfToken: string; initial: InboxData }) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; undo?: string } | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const titles = new Map(data.questions.map((question) => [question.slug, question.title]));

  async function send(body: Record<string, unknown>, done: { text: string; undo?: string }) {
    setBusy(true);
    try {
      const response = await fetch("/api/admin/research", {
        method: "POST",
        redirect: "manual",
        headers: { "content-type": "application/json", "x-csrf-token": csrfToken },
        body: JSON.stringify(body),
      });
      if (response.type === "opaqueredirect") throw new Error("Your sign-in expired. Refresh the page to sign in again.");
      const result = await response.json().catch(() => ({})) as InboxData & { error?: string | { message?: string } };
      if (!response.ok) {
        const message = typeof result.error === "string" ? result.error : result.error?.message;
        throw new Error(message || "That didn't save. Try again.");
      }
      setData(result);
      setNotice(done);
      return true;
    } catch (error) {
      setNotice({ text: error instanceof Error ? error.message : "That didn't save. Try again." });
      return false;
    } finally {
      setBusy(false);
    }
  }

  const decide = (source: SourceRow, state: "kept" | "dropped") =>
    send({ action: "decide", id: source.id, state, reason: reasons[source.id] }, { text: state === "kept" ? "Kept." : "Dropped.", undo: source.id });

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const text = data.webhookReady ? "On its way to Grok Bot." : "Saved. It will go out once the webhook is set up.";
    if (await send({ action: "ask", slug: values.get("slug"), request: values.get("request") }, { text })) form.reset();
  }

  async function copy(source: SourceRow) {
    try {
      await navigator.clipboard.writeText(newsEntryYaml(source));
      setNotice({ text: "Copied." });
    } catch {
      setNotice({ text: "Your browser blocked the copy. Select the text instead." });
    }
  }

  const heading = (source: SourceRow) => (
    <>
      <h3><a href={source.url} target="_blank" rel="noopener noreferrer nofollow">{source.title}</a></h3>
      <p className="ri-meta">
        {[source.author, source.published_at && day(source.published_at), SOURCE_TYPES[source.source_type], source.confidence !== "high" && `${source.confidence === "low" ? "Low" : "Medium"} confidence`].filter(Boolean).join(" · ")}
      </p>
    </>
  );
  const target = (source: SourceRow) => source.question_slug
    ? <a href={`/q/${source.question_slug}`}>{titles.get(source.question_slug) ?? source.question_slug}</a>
    : <strong>{source.suggested_question}</strong>;
  const missing = [!data.webhookReady && "FORUM_RESEARCH_WEBHOOK_URL and FORUM_RESEARCH_WEBHOOK_KEY", !data.connectorReady && "FORUM_RESEARCH_MCP_KEY"].filter(Boolean);

  return (
    <div className="shell ri" aria-busy={busy}>
      {missing.length > 0 && (
        <p className="ri-notice ri-full"><strong>Setup isn't finished.</strong> Add {missing.join(" and ")} in Cloudflare.</p>
      )}
      <div className="ri-full" aria-live="polite" hidden={!notice}>
        {notice && (
          <p className="ri-notice">
            {notice.text}
            {notice.undo && <button className="ri-link" type="button" disabled={busy} onClick={() => void send({ action: "decide", id: notice.undo, state: "pending" }, { text: "Back in review." })}>Undo</button>}
          </p>
        )}
      </div>

      <div className="ri-main">
        <section aria-labelledby="ri-review">
          <h2 id="ri-review">{data.pending.length ? `${data.pending.length} to review` : "Nothing to review"}</h2>
          {!data.pending.length && <p className="ri-empty">Ask Grok Bot to look something up, and what it finds will show up here.</p>}
          {data.pending.map((source) => (
            <article className="ri-card" key={source.id}>
              <p className="ri-for">
                <span className={source.question_slug && source.effect === "supports" ? "ri-tag" : "ri-tag ri-tag--warn"}>{source.question_slug ? EFFECTS[source.effect] : "New question idea"}</span>
                {target(source)}
              </p>
              {heading(source)}
              <p>{source.summary}</p>
              <p><strong>{source.why}</strong></p>
              {source.quote && <blockquote>{source.quote}</blockquote>}
              {source.suggested_answer_change && <p><strong>Suggested change:</strong> {source.suggested_answer_change}</p>}
              {source.notes && <p><strong>Grok Bot's notes:</strong> {source.notes}</p>}
              <label htmlFor={`why-${source.id}`}>Why? Grok Bot sees this (optional)</label>
              <input id={`why-${source.id}`} maxLength={500} value={reasons[source.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [source.id]: event.target.value }))} />
              <div className="ri-actions">
                <button className="ri-button ri-button--main" type="button" disabled={busy} onClick={() => void decide(source, "kept")}>Keep</button>
                <button className="ri-button" type="button" disabled={busy} onClick={() => void decide(source, "dropped")}>Drop</button>
              </div>
            </article>
          ))}
        </section>

        {data.kept.length > 0 && (
          <section aria-labelledby="ri-kept">
            <h2 id="ri-kept">Kept, not on the site yet</h2>
            <p className="ri-empty">Add each one to its question file. It leaves this list when the page is live.</p>
            {data.kept.map((source) => (
              <article className="ri-card" key={source.id}>
                <p className="ri-for">{!source.question_slug && <span className="ri-tag ri-tag--warn">New question idea</span>}{target(source)}</p>
                {heading(source)}
                {source.question_slug && <pre>{newsEntryYaml(source).trimEnd()}</pre>}
                <div className="ri-actions">
                  {source.question_slug && <button className="ri-button ri-button--main" type="button" onClick={() => void copy(source)}>Copy</button>}
                  <button className="ri-button" type="button" disabled={busy} onClick={() => void send({ action: "decide", id: source.id, state: "done" }, { text: "Cleared." })}>Clear</button>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>

      <div className="ri-side">
        <section aria-labelledby="ri-ask">
          <h2 id="ri-ask">Ask Grok Bot</h2>
          <form onSubmit={(event) => void ask(event)}>
            <label htmlFor="ri-slug">Question</label>
            <select id="ri-slug" name="slug" required>
              {data.questions.map((question) => <option key={question.slug} value={question.slug}>{question.title}</option>)}
            </select>
            <label htmlFor="ri-request">What should it look up?</label>
            <textarea id="ri-request" name="request" required maxLength={1000} placeholder="Has anyone else tested this since December?" />
            <div className="ri-actions"><button className="ri-button ri-button--main" type="submit" disabled={busy || !data.questions.length}>Send</button></div>
          </form>
        </section>

        <section aria-labelledby="ri-activity">
          <h2 id="ri-activity">Recent activity</h2>
          {!data.activity.length && <p className="ri-empty">Nothing sent yet. New questions and replies go out within an hour of going live.</p>}
          <ul className="ri-activity">
            {data.activity.map((item) => (
              <li key={item.id}>
                <p><strong>{ACTIVITY[item.kind]}</strong>{item.question_slug && <>: <a href={`/q/${item.question_slug}`}>{titles.get(item.question_slug) ?? item.question_slug}</a></>}</p>
                {item.kind === "research.requested" && item.text && <p>{item.text}</p>}
                <p className="ri-meta">{outcome(item)} · {day(item.at)}</p>
                {item.result && item.result !== "found" && item.notes && <p>{item.notes}</p>}
                {item.state === "failed" && <button className="ri-link" type="button" disabled={busy} onClick={() => void send({ action: "retry", id: item.id }, { text: "Trying again." })}>Try again</button>}
              </li>
            ))}
          </ul>
          <div className="ri-actions"><button className="ri-button" type="button" disabled={busy} onClick={() => void send({ action: "test" }, { text: data.webhookReady ? "Test ping on its way. Check the Grok Bot chat." : "Saved. It will go out once the webhook is set up." })}>Send a test ping</button></div>
        </section>
      </div>
    </div>
  );
}

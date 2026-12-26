import { useState, type FormEvent } from "react";
import type { InboxData } from "@/lib/forum-research/admin";
import type { Activity, ReplyRow, ResearchRequest, SourceRow } from "@/lib/forum-research/contract";
import { CHECKS } from "@/lib/forum-research/grade";

const EFFECTS = {
  supports: "Supports the answer",
  challenges: "Challenges the answer",
  changes: "Changes the answer",
  answers: "Adds to the answer",
  builds: "Someone's build",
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

const NEEDS = { blocked: "Has a question", stalled: "Went quiet", failed: "Couldn't finish" } as const;

function outcome(item: Activity) {
  if (item.work === "claimed") return `${item.worker} is working on it`;
  if (item.work === "blocked") return "Waiting for your answer";
  if (item.work === "stalled") return "Nobody finished it after three tries";
  if (item.work === "closed") return "You closed it";
  if (item.work === "open" && item.state === "sent") return "Sent. Waiting for Grok Bot to start";
  if (item.work === "open") return delivery(item);
  return item.result ? `Grok Bot ${RESULTS[item.result]}` : delivery(item);
}

function delivery(item: Activity) {
  if (item.state === "failed") return `Not delivered. ${item.error ?? ""}`;
  if (item.state === "pending") return item.error ? `${item.error}. Trying again soon` : "Waiting to send";
  return "Sent to Grok Bot";
}

type Undo = { body: Record<string, unknown>; text: string };

export default function ResearchInbox({ csrfToken, initial }: { csrfToken: string; initial: InboxData }) {
  const [data, setData] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; undo?: Undo } | null>(null);
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const titles = new Map(data.questions.map((question) => [question.slug, question.title]));

  async function send(body: Record<string, unknown>, done: { text: string; undo?: Undo }) {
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
    send({ action: "decide", id: source.id, state, reason: reasons[source.id] }, {
      text: !source.question_slug ? (state === "kept" ? "Kept." : "Dropped.")
        : state === "kept" ? (source.state === "auto" ? "Marked as reviewed." : "Published. It can take a minute to show up.")
          : source.state === "pending" ? "Dropped." : "Taken down. It can take a minute to disappear.",
      undo: { body: { action: "decide", id: source.id, state: source.state }, text: source.state === "pending" ? "Back in review." : "Back on the site." },
    });

  async function publishAll(sources: SourceRow[]) {
    const items = sources.map(({ id }) => ({ id, reason: reasons[id] }));
    const saved = await send({ action: "publish_all", items }, {
      text: `Published ${items.length}. They can take a minute to show up.`,
      undo: { body: { action: "unpublish_all", ids: items.map(({ id }) => id) }, text: "All back in review." },
    });
    // The message and its Undo sit at the top of the page.
    if (saved) window.scrollTo({ top: 0 });
  }

  const decideReply = (reply: ReplyRow, state: "live" | "dropped" | "done") =>
    send({ action: "reply", id: reply.id, state }, {
      text: state === "done" ? "Cleared."
        : state === "live" ? (reply.question_slug ? "Published. It can take a minute to show up." : "Kept.")
          : reply.state === "live" ? "Taken down. It can take a minute to disappear." : "Dropped.",
      undo: { body: { action: "reply", id: reply.id, state: reply.state }, text: reply.state === "pending" ? "Back in review." : reply.question_slug ? "Back on the site." : "Back on the list." },
    });

  async function ask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const text = data.webhookReady ? "On its way to Grok Bot." : "Saved. It will go out once the webhook is set up.";
    if (await send({ action: "ask", slug: values.get("slug"), request: values.get("request") }, { text })) form.reset();
  }

  async function answer(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    await send({ action: "answer", id, answer: new FormData(event.currentTarget).get("answer") }, { text: "Answer on its way to Grok Bot." });
  }

  const requestCard = (item: ResearchRequest) => {
    const open = item.answers.find((entry) => entry.answer === null);
    const close = <button className="ri-button" type="button" disabled={busy} onClick={() => void send({ action: "close", id: item.event_id }, { text: "Closed." })}>Close it</button>;
    return (
      <article className="ri-card" key={item.event_id}>
        <p className="ri-for"><span className="ri-tag ri-tag--warn">{NEEDS[item.state as keyof typeof NEEDS]}</span>{item.question_slug && <a href={`/q/${item.question_slug}`}>{titles.get(item.question_slug) ?? item.question_slug}</a>}</p>
        <h3>{open ? open.question : item.state === "failed" ? item.notes ?? "Grok Bot didn't say why." : "Nobody finished this after three tries."}</h3>
        <p><strong>{item.event === "research.requested" ? "You asked:" : item.event === "reply.created" ? "New reply:" : "New question."}</strong> {item.request ?? item.post}</p>
        {open ? (
          <form onSubmit={(event) => void answer(event, item.event_id)}>
            <label htmlFor={`answer-${item.event_id}`}>Your answer</label>
            <textarea id={`answer-${item.event_id}`} name="answer" required maxLength={1000} />
            <div className="ri-actions"><button className="ri-button ri-button--main" type="submit" disabled={busy}>Send answer</button>{close}</div>
          </form>
        ) : (
          <div className="ri-actions">
            <button className="ri-button ri-button--main" type="button" disabled={busy} onClick={() => void send({ action: "again", id: item.event_id }, { text: "Asking again." })}>Ask again</button>
            {close}
          </div>
        )}
      </article>
    );
  };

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
  const grade = (source: SourceRow) => source.grade && (
    <p className="ri-meta">Jev: {Object.entries(source.grade.scores).map(([name, score]) => `${CHECKS[name] ?? name} ${Math.round(score * 100)}%`).join(" · ")}</p>
  );
  const details = (source: SourceRow) => (
    <>
      {heading(source)}
      <p>{source.summary}</p>
      <p><strong>{source.why}</strong></p>
      {source.quote && <blockquote>{source.quote}</blockquote>}
      {source.suggested_answer_change && <p><strong>Suggested change:</strong> {source.suggested_answer_change}</p>}
      {source.notes && <p><strong>Grok Bot's notes:</strong> {source.notes}</p>}
      {source.state === "pending" && source.held && <p><strong>Why it's waiting:</strong> {source.held}</p>}
      {grade(source)}
      <label htmlFor={`why-${source.id}`}>Why? Grok Bot sees this (optional)</label>
      <input id={`why-${source.id}`} maxLength={500} value={reasons[source.id] ?? ""} onChange={(event) => setReasons((current) => ({ ...current, [source.id]: event.target.value }))} />
    </>
  );
  const buttons = (source: SourceRow, yes: string, no: string) => (
    <div className="ri-actions">
      <button className="ri-button ri-button--main" type="button" disabled={busy} onClick={() => void decide(source, "kept")}>{yes}</button>
      <button className="ri-button" type="button" disabled={busy} onClick={() => void decide(source, "dropped")}>{no}</button>
    </div>
  );
  const effect = (source: SourceRow) => (
    <span className={source.question_slug && source.effect !== "challenges" && source.effect !== "changes" ? "ri-tag" : "ri-tag ri-tag--warn"}>{source.question_slug ? EFFECTS[source.effect] : "New question idea"}</span>
  );
  const replyCard = (reply: ReplyRow) => {
    const waiting = reply.state === "pending";
    const page = reply.question_slug;
    return (
      <article className="ri-card" key={reply.id}>
        <p className="ri-for"><span className={page ? "ri-tag" : "ri-tag ri-tag--warn"}>{page ? "Reply" : "New question"}</span>{page && <a href={`/q/${page}`}>{titles.get(page) ?? page}</a>}</p>
        <h3><a href={reply.linkedin} target="_blank" rel="noopener noreferrer nofollow">{reply.name}</a></h3>
        <p className="ri-meta">
          {day(reply.created_at)} · {reply.person ? `In the CRM${reply.person.name && reply.person.name !== reply.name ? ` as ${reply.person.name}` : ""}${reply.person.role ? `: ${reply.person.role}` : ""}` : "Not in the CRM yet"}
        </p>
        <p className="ri-text">{reply.text}</p>
        <div className="ri-actions">
          {waiting && <button className="ri-button ri-button--main" type="button" disabled={busy} onClick={() => void decideReply(reply, "live")}>{page ? "Publish" : "Keep"}</button>}
          {!waiting && !reply.person && <button className="ri-button ri-button--main" type="button" disabled={busy} onClick={() => void send({ action: "add_person", id: reply.id }, { text: "Added to the CRM." })}>Add to the CRM</button>}
          <button className="ri-button" type="button" disabled={busy} onClick={() => void decideReply(reply, waiting || page ? "dropped" : "done")}>{waiting ? "Drop" : page ? "Take down" : "Clear"}</button>
        </div>
      </article>
    );
  };
  const onPages = data.liveReplies.filter((reply) => reply.question_slug);
  const asked = data.liveReplies.filter((reply) => !reply.question_slug);
  const published = data.kept.filter((source) => source.question_slug);
  const ideas = data.kept.filter((source) => !source.question_slug);
  const publishable = data.pending.filter((source) => source.question_slug);
  const missing = [!data.webhookReady && "FORUM_RESEARCH_WEBHOOK_URL and FORUM_RESEARCH_WEBHOOK_KEY", !data.connectorReady && "FORUM_RESEARCH_MCP_KEY", !data.graderReady && "JEV_API_KEY"].filter(Boolean);

  return (
    <div className="shell ri" aria-busy={busy}>
      {missing.length > 0 && (
        <p className="ri-notice ri-full"><strong>Setup isn't finished.</strong> Add {missing.join(" and ")} in Cloudflare.{!data.graderReady && " Nothing publishes on its own until Jev can grade it."}</p>
      )}
      <div className="ri-full" aria-live="polite" hidden={!notice}>
        {notice && (
          <p className="ri-notice">
            {notice.text}
            {notice.undo && <button className="ri-link" type="button" disabled={busy} onClick={() => void send(notice.undo!.body, { text: notice.undo!.text })}>Undo</button>}
          </p>
        )}
      </div>

      <div className="ri-main">
        {data.needsUs.length > 0 && (
          <section aria-labelledby="ri-needs">
            <h2 id="ri-needs">{data.needsUs.length === 1 ? "1 request needs you" : `${data.needsUs.length} requests need you`}</h2>
            {data.needsUs.map(requestCard)}
          </section>
        )}

        {data.replies.length > 0 && (
          <section aria-labelledby="ri-replies">
            <h2 id="ri-replies">{data.replies.length === 1 ? "1 person wrote in" : `${data.replies.length} people wrote in`}</h2>
            <p className="ri-empty">Anyone can type any LinkedIn link, so check it's really them. {data.replies.some((reply) => !reply.person) && "People we don't have yet get added to the CRM when you publish or keep what they sent."}</p>
            {data.replies.map(replyCard)}
          </section>
        )}

        {data.auto.length > 0 && (
          <section aria-labelledby="ri-auto">
            <h2 id="ri-auto">{data.auto.length} live without review</h2>
            <p className="ri-empty">These passed every check and went live on their own.</p>
            {data.auto.map((source) => (
              <article className="ri-card" key={source.id}>
                <p className="ri-for">{effect(source)}{target(source)}</p>
                {details(source)}
                {buttons(source, "Looks good", "Take down")}
              </article>
            ))}
          </section>
        )}

        <section aria-labelledby="ri-review">
          <div className="ri-top">
            <h2 id="ri-review">{data.pending.length ? `${data.pending.length} to review` : data.replies.length ? "No sources to review" : "Nothing to review"}</h2>
            {publishable.length > 1 && <button className="ri-button ri-button--main" type="button" disabled={busy} onClick={() => void publishAll(publishable)}>{publishable.length === data.pending.length ? "Publish all" : `Publish all ${publishable.length} sources`}</button>}
          </div>
          {!data.pending.length && <p className="ri-empty">Ask Grok Bot to look something up, and what it finds will show up here.</p>}
          {data.pending.map((source) => (
            <article className="ri-card" key={source.id}>
              <p className="ri-for">{effect(source)}{target(source)}</p>
              {details(source)}
              {buttons(source, source.question_slug ? "Publish" : "Keep", "Drop")}
            </article>
          ))}
        </section>

        {ideas.length + asked.length > 0 && (
          <section aria-labelledby="ri-ideas">
            <h2 id="ri-ideas">Question ideas you kept</h2>
            {asked.map(replyCard)}
            {ideas.map((source) => (
              <article className="ri-card" key={source.id}>
                <p className="ri-for">{target(source)}</p>
                {heading(source)}
                <div className="ri-actions">
                  <button className="ri-button" type="button" disabled={busy} onClick={() => void send({ action: "decide", id: source.id, state: "done" }, { text: "Cleared." })}>Clear</button>
                </div>
              </article>
            ))}
          </section>
        )}

        {published.length + onPages.length > 0 && (
          <section aria-labelledby="ri-live">
            <h2 id="ri-live">Reviewed and live</h2>
            {onPages.map(replyCard)}
            {published.map((source) => (
              <article className="ri-card" key={source.id}>
                <p className="ri-for">{effect(source)}{target(source)}</p>
                {heading(source)}
                {grade(source)}
                <div className="ri-actions">
                  <button className="ri-button" type="button" disabled={busy} onClick={() => void decide(source, "dropped")}>Take down</button>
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

        <section aria-labelledby="ri-publishing">
          <h2 id="ri-publishing">Publish without review</h2>
          <p className="ri-empty">Only first-hand sources that Jev passes. The rest wait for you.</p>
          {data.questions.map((question) => (
            <label className="ri-switch" key={question.slug}>
              <input type="checkbox" checked={question.autoPublish} disabled={busy} onChange={(event) => void send({ action: "auto", slug: question.slug, on: event.target.checked }, { text: event.target.checked ? "On. Good sources will go live on their own." : "Off. Everything new waits for you." })} />
              {question.title}
            </label>
          ))}
          {data.jev.decided > 0 && <p className="ri-meta">Jev agreed with your call on {data.jev.agreed} of {data.jev.decided}.</p>}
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
                {item.state === "failed" && (item.work === null || item.work === "open") && <button className="ri-link" type="button" disabled={busy} onClick={() => void send({ action: "retry", id: item.id }, { text: "Trying again." })}>Try again</button>}
              </li>
            ))}
          </ul>
          <div className="ri-actions"><button className="ri-button" type="button" disabled={busy} onClick={() => void send({ action: "test" }, { text: data.webhookReady ? "Test ping on its way. Check the Grok Bot chat." : "Saved. It will go out once the webhook is set up." })}>Send a test ping</button></div>
        </section>
      </div>
    </div>
  );
}

import type { CrmPerson } from "./crm";
import type { ReplyPerson } from "./forum-research/contract";
import { linkedInSignupError, normalizeLinkedInProfile } from "./linkedin";

export const REPLY_LIMITS = { name: 80, minText: 20, text: 1500 } as const;

/** Drops control characters and the invisible ones that can reorder or hide text. */
const visible = (value: unknown) =>
  typeof value === "string" ? value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, " ").trim() : "";

export type ReplyInput = { slug: string | null; name: string; linkedin: string; text: string };

/** What someone sent through the form, cleaned up, or what they need to fix. */
export function parseReply(body: Record<string, unknown>): ReplyInput | { error: string } {
  const slug = typeof body.slug === "string" && body.slug ? body.slug : null;
  const text = visible(body.text).replace(/\n{3,}/g, "\n\n");
  const name = visible(body.name).replace(/\s+/g, " ");
  if (text.length < REPLY_LIMITS.minText) return { error: slug ? "Tell us a bit more about what happened." : "Tell us a bit more about your question." };
  if (text.length > REPLY_LIMITS.text) return { error: `Keep it under ${REPLY_LIMITS.text.toLocaleString("en-US")} characters.` };
  if (!/\p{L}.*\p{L}/u.test(name) || name.length > REPLY_LIMITS.name || /[<>@]|:\/\//.test(name)) return { error: "Add your name." };
  const linkedin = normalizeLinkedInProfile(body.linkedin);
  if (!linkedin) return { error: linkedInSignupError(body.linkedin)! };
  return { slug, name, linkedin: linkedin.toLowerCase(), text };
}

export function toReplyPerson(person: CrmPerson): ReplyPerson {
  return {
    id: person.id,
    name: person.fullName || null,
    role: [person.jobTitle, person.company].filter(Boolean).join(", ") || null,
  };
}

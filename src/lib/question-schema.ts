import { z } from "astro/zod";
import { unknownAuthorIds } from "../data/authors";

const calendarDate = z.preprocess(
  (value) => (value instanceof Date && !Number.isNaN(value.getTime()) ? value.toISOString().slice(0, 10) : value),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a YYYY-MM-DD date."),
);
const text = z.string().trim().min(1).refine((value) => !value.includes("\u2014"), "Remove the em dash.");
const source = z.object({
  label: text,
  url: z.string().regex(/^(?:https:\/\/|\/(?!\/))/, "Use an https:// link or a path on this site."),
});

const entry = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("member"),
    /** Author id from `src/data/authors.ts`. */
    author: z.string().trim().min(1),
    /** They tried it themselves. */
    firsthand: z.boolean(),
    /** The point they make, so the heading makes sense on its own. */
    title: text,
    date: calendarDate,
    body: text,
    source,
  }),
  z.object({ kind: z.literal("news"), title: text, date: calendarDate, body: text, why: text, source }),
]);

export const questionSchema = z
  .object({
    question: text.refine((value) => value.endsWith("?"), "End the question with a question mark."),
    topic: text,
    description: text.max(160),
    /** Profound prompts tracking this question page. */
    trackedPrompts: z.array(text).min(1).optional(),
    publishDate: calendarDate,
    updatedDate: calendarDate,
    /** The answer in a few words, shown as its heading. No closing period. */
    headline: text.max(90).refine((value) => !value.endsWith("."), "Leave off the closing period."),
    /** The evidence. Don't repeat the headline. */
    answer: z.array(text).min(1),
    /** What people ask next. Each answer has to make sense without the rest of the page. */
    followUps: z
      .array(z.object({ question: text.refine((value) => value.endsWith("?"), "End the question with a question mark."), answer: text, source }))
      .default([]),
    /** Heading for a section of things people built. Leave out to skip the section. */
    builders: text.optional(),
    research: z
      .object({
        /** What Grok Bot should look for. Changing this sends it a new request. */
        lookingFor: text.max(1000).optional(),
        /** One sentence on what counts as the topic. Jev grades sources against it. */
        topicMeans: text.max(400).optional(),
        /** First-hand sources with a confirmed quote go live without review. Can be switched in the inbox. */
        autoPublish: z.boolean().default(false),
      })
      .optional(),
    /** What could change the answer next. */
    watching: text.optional(),
    table: z
      .object({
        title: text,
        caption: text,
        columns: z.array(text).min(2),
        rows: z.array(z.array(text)).min(1),
        source,
      })
      .optional(),
    /** Newest first. */
    entries: z.array(entry).min(1),
    /** Newest first. */
    history: z.array(z.object({ date: calendarDate, change: text })).min(1),
  })
  .superRefine((data, ctx) => {
    const fail = (message: string, path: Array<string | number>) => ctx.addIssue({ code: "custom", message, path });
    if (!data.entries.some((item) => item.kind === "member" && item.firsthand)) {
      fail("Add at least one first-hand member entry before publishing a question.", ["entries"]);
    }
    data.entries.forEach((item, index) => {
      if (item.kind === "member" && unknownAuthorIds([item.author]).length) {
        fail(`Unknown author id "${item.author}". Add them to src/data/authors.ts.`, ["entries", index, "author"]);
      }
    });
    for (const key of ["entries", "history"] as const) {
      if (data[key].some((item, index) => index > 0 && item.date > data[key][index - 1].date)) fail("List the newest first.", [key]);
    }
    if (data.history[0].date !== data.updatedDate) fail("updatedDate must match the newest history date.", ["updatedDate"]);
    if (data.updatedDate < data.publishDate) fail("updatedDate cannot be before publishDate.", ["updatedDate"]);
    data.table?.rows.forEach((row, index) => {
      if (row.length !== data.table!.columns.length) fail("Every row needs one cell per column.", ["table", "rows", index]);
    });
  });

export type Question = z.infer<typeof questionSchema>;

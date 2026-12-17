import { z } from "zod";

const line = z.string().trim().min(1).regex(/^[^\r\n]+$/, "Use one line");
const link = z.strictObject({
  label: line,
  url: z.url({ protocol: /^https$/ }).regex(/^https:\/\/[^\s<>"]+$/, "Use an absolute HTTPS URL"),
});

export const roomSchema = z.strictObject({
  title: line,
  links: z.array(link).default([]),
});

export const aboutSchema = roomSchema.extend({
  name: line,
  tagline: line,
  role: line,
  company: line,
  location: line,
  coFounderOf: line,
});

export const postSchema = z.strictObject({
  title: line,
  date: z.iso.date(),
  category: line.optional(),
  summary: line.optional(),
  draft: z.boolean(),
});

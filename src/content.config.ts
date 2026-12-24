import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { assertBlogSlug, blogSlugFromFilename } from "./lib/blog";
import { blogPostSchema } from "./lib/blog-schema";
import { questionSchema } from "./lib/question-schema";
import { assertQuestionSlug } from "./lib/questions";
import { memberProfileSchema, memberIdFromFilename } from "./lib/member-schema";

const blog = defineCollection({
  loader: glob({
    base: "./src/content/blog",
    pattern: ["**/*.md", "!README.md", "!**/README.md", "!_*.md", "!**/_*.md"],
    generateId: ({ entry }) => assertBlogSlug(blogSlugFromFilename(entry)),
  }),
  schema: blogPostSchema,
});

const members = defineCollection({
  loader: glob({
    base: "./src/content/members",
    pattern: "*.json",
    generateId: ({ entry, data }) => memberIdFromFilename(entry, data),
  }),
  schema: memberProfileSchema,
});

/** One file per question. The filename is the permanent URL under `/q/`. */
const questions = defineCollection({
  loader: glob({
    base: "./src/content/questions",
    pattern: "*.yaml",
    generateId: ({ entry }) => assertQuestionSlug(entry.replace(/\.yaml$/, "")),
  }),
  schema: questionSchema,
});

export const collections = { blog, members, questions };

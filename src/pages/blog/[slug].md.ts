import type { APIRoute } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";
import { blogPostPath, resolveAuthors } from "@/lib/blog";
import { renderPostMarkdown } from "@/lib/page-markdown";
import { questionPath, questionsCiting } from "@/lib/questions";

export const prerender = true;

export async function getStaticPaths() {
  const posts = await getCollection("blog");
  return posts.map((post) => ({ params: { slug: post.id }, props: { post } }));
}

export const GET: APIRoute<{ post: CollectionEntry<"blog"> }> = async ({ props: { post } }) => {
  const path = blogPostPath(post.id);
  const questions = questionsCiting(path, await getCollection("questions"));
  return new Response(renderPostMarkdown({
    path,
    data: post.data,
    body: post.body ?? "",
    authors: resolveAuthors(post.data.authors),
    questions: questions.map((question) => ({ title: question.question, path: questionPath(question.id) })),
  }), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });
};

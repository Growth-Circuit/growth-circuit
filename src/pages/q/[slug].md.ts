import type { APIRoute, GetStaticPaths } from "astro";
import { getCollection, type CollectionEntry } from "astro:content";
import { renderQuestionMarkdown } from "@/lib/questions";

export const prerender = true;

export const getStaticPaths = (async () =>
  (await getCollection("questions")).map((entry) => ({ params: { slug: entry.id }, props: { entry } }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ entry: CollectionEntry<"questions"> }> = ({ props }) =>
  new Response(renderQuestionMarkdown(props.entry.id, props.entry.data), {
    headers: { "Content-Type": "text/markdown; charset=utf-8" },
  });

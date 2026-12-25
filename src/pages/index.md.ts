import { renderHomeMarkdown } from "@/lib/page-markdown";

export const prerender = true;

export const GET = () => new Response(renderHomeMarkdown(), { headers: { "Content-Type": "text/markdown; charset=utf-8" } });

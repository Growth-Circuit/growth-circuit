import type { APIRoute } from "astro";

export const prerender = true;

const siteUrl = import.meta.env.PUBLIC_SITE_URL || "https://growthcircuit.club";

export const GET: APIRoute = () => {
  return new Response(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /auth/",
      "Disallow: /community/",
      `Sitemap: ${new URL("/sitemap-index.xml", siteUrl).toString()}`,
      "",
    ].join("\n"),
    {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
      },
    },
  );
};

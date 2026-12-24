import { expect, test } from "@playwright/test";

test("publishes every question as one JSON feed", async ({ request }) => {
  const response = await request.get("/q/index.json");
  expect(response.ok()).toBe(true);
  const { questions } = await response.json();
  expect(questions[0]).toMatchObject({ slug: expect.any(String), short_answer: expect.any(String), known_urls: expect.any(Array) });
});

test("keeps the research inbox closed without a Cloudflare Access login", async ({ request }) => {
  const response = await request.get("/admin/research", { maxRedirects: 0 });
  expect(response.status()).toBe(404);
  expect(response.headers()["cache-control"]).toContain("no-store");
});

test("keeps the research API and connector closed to the public", async ({ request }) => {
  expect((await request.post("/api/admin/research", { data: { action: "test" } })).status()).toBeGreaterThanOrEqual(400);
  expect([401, 503]).toContain((await request.post("/api/forum/mcp", { data: {} })).status());
});

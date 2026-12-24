import { expect, test } from "@playwright/test";

test("publishes every question as one JSON feed", async ({ request }) => {
  const response = await request.get("/q/index.json");
  expect(response.ok()).toBe(true);
  const { questions } = await response.json();
  expect(questions[0]).toMatchObject({ slug: expect.any(String), short_answer: expect.any(String), known_urls: expect.any(Array) });
});

test("sends signed-out visitors to sign in before the research inbox", async ({ request }) => {
  const response = await request.get("/admin/research", { maxRedirects: 0 });
  expect(response.status()).toBe(303);
  expect(response.headers().location).toBe("/auth?next=/admin/research");
});

test("keeps the research API and connector closed to the public", async ({ request }) => {
  expect((await request.post("/api/admin/research", { data: { action: "test" } })).status()).toBeGreaterThanOrEqual(400);
  expect([401, 503]).toContain((await request.post("/api/forum/mcp", { data: {} })).status());
});

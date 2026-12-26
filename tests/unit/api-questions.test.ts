import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:workers";
import { POST } from "../../src/pages/api/questions";

const addReply = vi.fn();
const send = vi.fn();
const rate = vi.fn();
const notion = vi.fn();
const good = { slug: "free-vs-paid-models", name: "Sam Lee", linkedin: "linkedin.com/in/SamLee/", text: "We ran 400 calls through it and it held up." };

function post(body: unknown, origin = "https://growthcircuit.club") {
  return POST({
    request: new Request("https://growthcircuit.club/api/questions", { method: "POST", headers: { origin, "content-type": "application/json" }, body: JSON.stringify(body) }),
    url: new URL("https://growthcircuit.club/api/questions"),
  } as never);
}

beforeEach(() => {
  addReply.mockReset().mockResolvedValue("added");
  send.mockReset().mockResolvedValue(undefined);
  rate.mockReset().mockImplementation(async () => Response.json({ ok: true }));
  notion.mockReset().mockImplementation(async () => Response.json({ results: [] }));
  vi.stubGlobal("fetch", notion);
  vi.spyOn(console, "error").mockImplementation(() => {});
  Object.assign(env, {
    ASSETS: { fetch: async () => Response.json({ questions: [{ slug: good.slug, title: "Do you need to pay?" }] }) },
    FORUM_RESEARCH: { idFromName: () => "forum", get: () => ({ addReply }) },
    CRM_PERSON_LOCK: { getByName: () => ({ fetch: rate }) },
    EMAIL: { send },
    NOTION_API_TOKEN: "token",
    NOTION_PEOPLE_DATA_SOURCE_ID: "people",
  });
});

describe("POST /api/questions", () => {
  it("saves a reply with a clean LinkedIn link, looks them up, and emails Nick", async () => {
    notion.mockResolvedValue(Response.json({ results: [{ id: "person-1", properties: {
      Name: { title: [{ plain_text: "Sam Lee" }] }, "LinkedIn profile": { url: "https://www.linkedin.com/in/samlee" },
      "Job title": { rich_text: [{ plain_text: "Head of Growth" }] }, Company: { rich_text: [{ plain_text: "Acme" }] },
    } }] }));
    expect((await post(good)).status).toBe(200);
    expect(addReply).toHaveBeenCalledWith({
      question_slug: good.slug, name: "Sam Lee", linkedin: "https://www.linkedin.com/in/samlee", text: good.text,
      person: { id: "person-1", name: "Sam Lee", role: "Head of Growth, Acme" },
    });
    expect(notion).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: "nick@growthcircuit.club", subject: "New reply from Sam Lee" }));
  });

  it("takes a new question without a slug", async () => {
    expect((await post({ ...good, slug: null })).status).toBe(200);
    expect(addReply).toHaveBeenCalledWith(expect.objectContaining({ question_slug: null, person: null }));
  });

  it("still saves the reply when Notion or email is down", async () => {
    notion.mockRejectedValue(new Error("down"));
    send.mockRejectedValue(new Error("down"));
    expect((await post(good)).status).toBe(200);
    expect(addReply).toHaveBeenCalledOnce();
  });

  it("needs a personal LinkedIn profile, a name and something to say", async () => {
    const cases: Array<[object, string]> = [
      [{ linkedin: "" }, "Add your LinkedIn profile URL."],
      [{ linkedin: "https://www.linkedin.com/company/acme" }, "Use your personal LinkedIn profile URL, not a company or school page."],
      [{ linkedin: "https://example.com/in/sam" }, "Use a personal LinkedIn profile URL, like https://www.linkedin.com/in/your-name."],
      [{ name: "https://spam.example" }, "Add your name."],
      [{ text: "Nice" }, "Tell us a bit more about what happened."],
      [{ text: "a".repeat(1501) }, "Keep it under 1,500 characters."],
    ];
    for (const [change, error] of cases) {
      const response = await post({ ...good, ...change });
      expect(response.status).toBe(422);
      await expect(response.json()).resolves.toEqual({ error });
    }
    expect(addReply).not.toHaveBeenCalled();
  });

  it("turns away other sites, bots, unknown questions and floods", async () => {
    expect((await post(good, "https://evil.example")).status).toBe(403);
    expect((await post({ ...good, website: "https://spam.example" })).status).toBe(200);
    expect((await post({ ...good, slug: "not-a-question" })).status).toBe(404);
    expect((await post({ ...good, text: "a".repeat(9000) })).status).toBe(400);
    rate.mockResolvedValue(Response.json({}, { status: 429 }));
    expect((await post(good)).status).toBe(429);
    expect(addReply).not.toHaveBeenCalled();
  });
});

import { beforeEach, describe, expect, it, vi } from "vitest";
import { env } from "cloudflare:workers";
import { POST } from "../../src/pages/api/questions";

const addReply = vi.fn();
const send = vi.fn();
const rate = vi.fn();
const find = vi.fn();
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
  find.mockReset().mockResolvedValue(null);
  vi.spyOn(console, "error").mockImplementation(() => {});
  Object.assign(env, {
    ASSETS: { fetch: async () => Response.json({ questions: [{ slug: good.slug, title: "Do you need to pay?" }] }) },
    FORUM_RESEARCH: { idFromName: () => "forum", get: () => ({ addReply }) },
    CRM_PERSON_LOCK: { getByName: () => ({ fetch: rate }) },
    EMAIL: { send },
    NICK_CRM: { find },
  });
});

describe("POST /api/questions", () => {
  it("saves a reply with a clean LinkedIn link, looks them up, and emails Nick", async () => {
    find.mockResolvedValue({ id: 7, name: "Sam Lee", role: "Head of Growth, Acme" });
    expect((await post(good)).status).toBe(200);
    expect(addReply).toHaveBeenCalledWith({
      question_slug: good.slug, name: "Sam Lee", linkedin: "https://www.linkedin.com/in/samlee", text: good.text,
      person: { id: 7, name: "Sam Lee", role: "Head of Growth, Acme" },
    });
    expect(find).toHaveBeenCalledWith("https://www.linkedin.com/in/samlee");
    expect(send).toHaveBeenCalledWith(expect.objectContaining({ to: "nick@growthcircuit.club", subject: "New reply from Sam Lee" }));
  });

  it("takes a new question without a slug", async () => {
    expect((await post({ ...good, slug: null })).status).toBe(200);
    expect(addReply).toHaveBeenCalledWith(expect.objectContaining({ question_slug: null, person: null }));
  });

  it("still saves the reply when the CRM or email is down", async () => {
    find.mockRejectedValue(new Error("down"));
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

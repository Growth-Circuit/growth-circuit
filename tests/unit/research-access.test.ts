import { generateKeyPair, SignJWT } from "jose";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { accessEmail } from "../../src/lib/forum-research/access";

const env = { ACCESS_TEAM_DOMAIN: "team.example.com", ACCESS_RESEARCH_AUD: "research-aud" };
let keys: Awaited<ReturnType<typeof generateKeyPair>>;
let otherKeys: typeof keys;
beforeAll(async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  [keys, otherKeys] = await Promise.all([generateKeyPair("RS256"), generateKeyPair("RS256")]);
});

type Options = { iss?: string; aud?: string; exp?: string | number; claims?: Record<string, unknown>; key?: CryptoKey };
async function check({ iss = "https://team.example.com", aud = "research-aud", exp = "5m", claims = { email: "Admin@Example.com" }, key = keys.privateKey }: Options = {}, bindings: Parameters<typeof accessEmail>[1] = env) {
  const token = await new SignJWT(claims).setProtectedHeader({ alg: "RS256" }).setIssuer(iss).setAudience(aud).setExpirationTime(exp).sign(key);
  return accessEmail(new Request("https://x.example/", { headers: { "cf-access-jwt-assertion": token } }), bindings, async () => keys.publicKey);
}

describe("research inbox sign-in", () => {
  it("accepts a valid Cloudflare Access login", async () => expect(await check()).toBe("admin@example.com"));
  it("rejects a token signed by someone else", async () => expect(await check({ key: otherKeys.privateKey })).toBeNull());
  it("rejects a login for another Access app", async () => expect(await check({ aud: "crm-aud" })).toBeNull());
  it("rejects a login from another team", async () => expect(await check({ iss: "https://evil.example.com" })).toBeNull());
  it("rejects an expired login", async () => expect(await check({ exp: 1000 })).toBeNull());
  it("rejects a service token, which has no email", async () => expect(await check({ claims: { common_name: "bot" } })).toBeNull());
  it("stays shut when Access is not configured", async () => {
    expect(await check({}, {})).toBeNull();
    expect(await check({}, { ACCESS_TEAM_DOMAIN: env.ACCESS_TEAM_DOMAIN })).toBeNull();
  });
  it("rejects a request with no token or a plain email header", async () => {
    const request = new Request("https://x.example/", { headers: { "cf-access-authenticated-user-email": "admin@example.com" } });
    expect(await accessEmail(request, env)).toBeNull();
  });
});

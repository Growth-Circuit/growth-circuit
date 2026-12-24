import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

export type AccessEnv = { ACCESS_TEAM_DOMAIN?: string; ACCESS_RESEARCH_AUD?: string };

const keySets = new Map<string, JWTVerifyGetKey>();

function teamKeys(issuer: string) {
  let keys = keySets.get(issuer);
  if (!keys) {
    keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`));
    keySets.set(issuer, keys);
  }
  return keys;
}

/** The signed-in admin's email from Cloudflare Access, or null. Who gets in is set in the Access policy. */
export async function accessEmail(request: Request, env: AccessEnv, keys?: JWTVerifyGetKey): Promise<string | null> {
  const token = request.headers.get("cf-access-jwt-assertion");
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_RESEARCH_AUD) return null;
  const issuer = `https://${env.ACCESS_TEAM_DOMAIN}`;
  try {
    const { payload } = await jwtVerify(token, keys ?? teamKeys(issuer), {
      issuer,
      audience: env.ACCESS_RESEARCH_AUD,
      algorithms: ["RS256"],
      requiredClaims: ["exp"],
    });
    return typeof payload.email === "string" && payload.email ? payload.email.toLowerCase() : null;
  } catch (error) {
    console.error(JSON.stringify({ event: "research_access_denied", reason: error instanceof Error ? error.name : "unknown" }));
    return null;
  }
}

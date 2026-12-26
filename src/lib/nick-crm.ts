import type { ReplyPerson } from "./forum-research/contract";

/** The only two things this site can do in Nick's CRM. It runs in the `rolodex` Worker (`src/worker/growthCircuit.ts` in the CRM repo). */
export type NickCrm = {
  find(linkedin: string): Promise<ReplyPerson | null>;
  /** Adds them if they're new, and the CRM looks up their profile. */
  add(name: string, linkedin: string): Promise<ReplyPerson>;
};

export type NickCrmBindings = { NICK_CRM?: NickCrm };

export function nickCrm(env: NickCrmBindings) {
  if (!env.NICK_CRM) throw new Error("NICK_CRM_UNAVAILABLE");
  return env.NICK_CRM;
}

import { urlKey, type SourceInput } from "./contract";

const MAX_BYTES = 3_000_000;
const INTRO = 1_500;
const AROUND_QUOTE = 4_000;
const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", mdash: "-", ndash: "-", hellip: "...", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"' };

export type PageCheck = {
  /** Why the quote couldn't be confirmed, or null when it was found on the page. */
  problem: string | null;
  /** The start of the page and the part around the quote. Null when we couldn't open it. */
  excerpt: string | null;
};

function readable(html: string) {
  return html
    .replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1\s*>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code: string) => {
      const point = code[0].toLowerCase() === "x" ? parseInt(code.slice(1), 16) : Number(code);
      return point <= 0x10ffff ? String.fromCodePoint(point) : " ";
    })
    .replace(/&([a-z]+);/gi, (match, name: string) => ENTITIES[name.toLowerCase()] ?? match)
    .normalize("NFKC")
    .replace(/\s+/g, " ")
    .trim();
}

/** Letters and numbers only, so spacing and quote styles don't matter. `at` maps each one back to the text. */
function letters(text: string) {
  const at: number[] = [];
  let value = "";
  for (const match of text.matchAll(/[\p{L}\p{N}]/gu)) {
    const lower = match[0].toLowerCase();
    value += lower;
    for (let index = 0; index < lower.length; index += 1) at.push(match.index);
  }
  return { value, at };
}

async function readText(response: Response) {
  const reader = response.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let text = "";
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    text += decoder.decode(value, { stream: true });
    if (size > MAX_BYTES) {
      await reader.cancel().catch(() => {});
      return text;
    }
  }
}

/** Opens the source, looks for the quote and returns the text around it. */
export async function checkPage(source: Pick<SourceInput, "url" | "quote">): Promise<PageCheck> {
  const unopened = { problem: "The link didn't open for our site.", excerpt: null };
  const key = urlKey(source.url);
  if (!key) return unopened;
  // X pages are empty without JavaScript. Its public embed endpoint returns the post's text.
  const post = key.match(/^x\.com\/status\/(\d+)$/)?.[1];
  const target = post
    ? `https://publish.x.com/oembed?omit_script=1&dnt=1&url=${encodeURIComponent(`https://x.com/i/status/${post}`)}`
    : source.url;
  try {
    const response = await fetch(target, {
      headers: { Accept: post ? "application/json" : "text/html,text/plain;q=0.9,*/*;q=0.5", "User-Agent": "Mozilla/5.0 (compatible; GrowthCircuitBot/1.0; +https://growthcircuit.club)" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      void response.body?.cancel().catch(() => {});
      return unopened;
    }
    const body = await readText(response);
    const text = readable(post ? String((JSON.parse(body) as { html?: string }).html ?? "") : body);
    const quote = letters(source.quote ?? "").value;
    const page = letters(text);
    const found = quote ? page.value.indexOf(quote) : -1;
    const start = Math.max(INTRO, (found < 0 ? 0 : page.at[found]) - AROUND_QUOTE / 2);
    return {
      problem: !quote ? "It has no quote to check." : found < 0 ? "The quote wasn't on the page when we checked." : null,
      excerpt: `${text.slice(0, INTRO)}${start > INTRO ? " ... " : ""}${text.slice(start, start + AROUND_QUOTE)}` || null,
    };
  } catch {
    return unopened;
  }
}

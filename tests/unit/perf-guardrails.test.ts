import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { isStaticAssetPath } from "../../src/lib/profound-agent-analytics";

const root = process.cwd();
const MAX_AVATAR_BYTES = 45 * 1024;
const MAX_BLOG_IMAGE_BYTES = 450 * 1024;
const MAX_GLOBAL_CSS_BYTES = 90 * 1024;

function walk(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

describe("performance and build guardrails", () => {
  it("never places test files inside src/pages (prevents bundling Vitest into the Worker)", () => {
    const pageFiles = walk(join(root, "src/pages"));
    const testFiles = pageFiles.filter((file) => /\.(test|spec)\.[cm]?[jt]sx?$/.test(file));
    expect(testFiles).toEqual([]);
  });

  it("disables OS system font scanning in Resvg OG rendering", () => {
    const source = readFileSync(join(root, "src/lib/og-render.ts"), "utf8");
    expect(source).toContain("loadSystemFonts: false");
  });

  it("prerenders static entrypoints (homepage and robots.txt)", () => {
    expect(readFileSync(join(root, "src/pages/index.astro"), "utf8")).toContain("export const prerender = true");
    expect(readFileSync(join(root, "src/pages/robots.txt.ts"), "utf8")).toContain("export const prerender = true");
  });

  it("excludes static assets from run_worker_first and Profound analytics", () => {
    const wrangler = readFileSync(join(root, "wrangler.jsonc"), "utf8");
    expect(wrangler).not.toMatch(/"run_worker_first"\s*:\s*true/);
    expect(wrangler).toContain("!/_astro/*");
    expect(wrangler).toContain("!/fonts/*");
    expect(wrangler).toContain("!/blog/*/img/*");
    expect(wrangler).toContain("!/og/*");

    for (const asset of [
      "/_astro/BaseLayout.css",
      "/fonts/parkinsans-variable.woff2",
      "/blog/decision-model-evals-with-jev/img/cost-and-speed.png",
      "/community/members/cheryl-wolf.png",
      "/og/home.png",
    ]) {
      expect(isStaticAssetPath(asset), asset).toBe(true);
    }
    for (const page of ["/", "/blog/decision-model-evals-with-jev", "/events", "/llms.txt", "/robots.txt", "/blog/rss.xml"]) {
      expect(isStaticAssetPath(page), page).toBe(false);
    }
  });

  it("configures valid long-lived caching headers for fonts and static images in public/_headers", () => {
    const headers = readFileSync(join(root, "public/_headers"), "utf8");
    expect(headers).toContain("/fonts/*");
    expect(headers).toContain("max-age=31536000, immutable");
    expect(headers).toContain("/blog/:slug/img/*");
    expect(headers).toContain("/og/*");
    // Cloudflare _headers allows at most one '*' wildcard per path rule.
    for (const line of headers.split("\n")) {
      if (line.startsWith("/")) {
        expect((line.match(/\*/g) ?? []).length, line).toBeLessThanOrEqual(1);
      }
    }
  });

  it("serves Parkinsans as preloaded WOFF2 with no raw TTF in public/fonts or duplicate @font-face", () => {
    const fontFiles = walk(join(root, "public/fonts")).map((f) => relative(root, f));
    expect(fontFiles).toContain("public/fonts/parkinsans-variable.woff2");
    expect(fontFiles.filter((f) => f.endsWith(".ttf"))).toEqual([]);

    const themeCss = readFileSync(join(root, "src/styles/site-theme.css"), "utf8");
    expect(themeCss).toContain("/fonts/parkinsans-variable.woff2");
    expect(themeCss).not.toContain("parkinsans-variable.ttf");

    const siteHead = readFileSync(join(root, "src/components/SiteHead.astro"), "utf8");
    expect(siteHead).toContain('rel="preload" href="/fonts/parkinsans-variable.woff2" as="font"');

    const indexAstro = readFileSync(join(root, "src/pages/index.astro"), "utf8");
    expect(indexAstro).not.toContain("@font-face");
  });

  it("keeps member and host avatars within the 45 KB size budget (run `npm run optimize:images` if this fails)", () => {
    const avatars = [...walk(join(root, "public/community/members")), ...walk(join(root, "public/hosts"))].filter(
      (file) => /\.(png|jpe?g|webp|avif)$/i.test(file),
    );
    const oversized = avatars
      .map((file) => ({ file: relative(root, file), bytes: statSync(file).size }))
      .filter((entry) => entry.bytes > MAX_AVATAR_BYTES);
    expect(oversized).toEqual([]);
  });

  it("keeps blog images within the 450 KB size budget (run `npm run optimize:images` if this fails)", () => {
    const blogImages = walk(join(root, "public/blog")).filter((file) => /\.(png|jpe?g|webp|avif)$/i.test(file));
    const oversized = blogImages
      .map((file) => ({ file: relative(root, file), bytes: statSync(file).size }))
      .filter((entry) => entry.bytes > MAX_BLOG_IMAGE_BYTES);
    expect(oversized).toEqual([]);
  });

  it("avoids per-frame mobile layout reflows in homepage-scene.js and load-time reflows in MemberPreview.astro", () => {
    const scene = readFileSync(join(root, "src/scripts/homepage-scene.js"), "utf8");
    const drawBgStart = scene.indexOf("function drawBg()");
    const drawBgEnd = scene.indexOf("function tint()");
    expect(drawBgStart).toBeGreaterThan(-1);
    expect(drawBgEnd).toBeGreaterThan(drawBgStart);
    expect(scene.slice(drawBgStart, drawBgEnd)).not.toContain("copyBottom()");
    expect(scene).toContain("visibilitychange");

    const preview = readFileSync(join(root, "src/components/MemberPreview.astro"), "utf8");
    expect(preview).not.toContain("links.forEach(positionReveal)");
  });

  it("keeps src/styles/global.css under the 90 KB growth budget", () => {
    expect(statSync(join(root, "src/styles/global.css")).size).toBeLessThanOrEqual(MAX_GLOBAL_CSS_BYTES);
  });
});

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { isStaticAssetPath } from "../../src/lib/profound-agent-analytics";

const root = process.cwd();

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
});

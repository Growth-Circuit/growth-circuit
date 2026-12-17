import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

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
});

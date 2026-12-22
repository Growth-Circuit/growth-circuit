import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { jobCompanyLogo, jobCompanyMonogram, registeredJobCompanyLogos } from "./job-company-logos";

describe("job company logos", () => {
  it("resolves every registered company logo to an existing local asset under public/", () => {
    const publicDir = join(process.cwd(), "public");
    const entries = Object.entries(registeredJobCompanyLogos());
    expect(entries.length).toBeGreaterThanOrEqual(13);

    for (const [company, assetPath] of entries) {
      expect(assetPath.startsWith("/"), company).toBe(true);
      const fullPath = join(publicDir, assetPath.replace(/^\/+/, ""));
      expect(existsSync(fullPath), `${company} -> ${assetPath}`).toBe(true);
      expect(statSync(fullPath).size, `${company} size`).toBeGreaterThan(100);
      expect(statSync(fullPath).size, `${company} size budget`).toBeLessThanOrEqual(45 * 1024);
    }
  });

  it("matches company names case-insensitively and falls back to clean monograms", () => {
    expect(jobCompanyLogo("Profound")).toBe("/community/logos/job-profound.png");
    expect(jobCompanyLogo("  Spring   Health ")).toBe("/community/logos/job-spring-health.png");
    expect(jobCompanyLogo("Unknown Startup")).toBeNull();

    expect(jobCompanyMonogram("Unknown Startup")).toBe("US");
    expect(jobCompanyMonogram("Acme")).toBe("AC");
    expect(jobCompanyMonogram("")).toBe("?");
  });
});

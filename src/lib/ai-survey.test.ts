import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { surveyCharts } from "@/data/ai-survey";
import { surveyHtml, surveyMarkdown } from "./ai-survey";

const body = readFileSync("src/content/blog/how-ai-pilled-marketers-use-ai.md", "utf8");

describe("survey post", () => {
  it("has counts that fit each group", () => {
    for (const [id, chart] of Object.entries(surveyCharts)) {
      for (const [group, answers] of Object.entries(chart.answers)) {
        expect(answers.counts, `${id} ${group}`).toHaveLength(chart.labels.length);
        const total = answers.counts.reduce((sum, count) => sum + count, 0);
        if (chart.pickSeveral) expect(Math.max(...answers.counts)).toBeLessThanOrEqual(answers.people);
        else expect(total, `${id} ${group}`).toBe(answers.people);
      }
    }
  });

  it("fills in every chart and quote", () => {
    expect(body).toContain("<survey-chart");
    for (const text of [surveyHtml(body), surveyMarkdown(body)]) expect(text).not.toMatch(/<survey-/);
    expect(surveyMarkdown(body)).not.toMatch(/<h2|\*[a-z ]+\*,/);
  });

  it("explains itself to a reader who only sees the Markdown", () => {
    const text = surveyMarkdown(body);
    expect(text).toContain("- **Builders:** Make the tools");
    expect(text).toContain("| Run agents on a schedule | 24 (60%) | 16 |");
    expect(text).toContain("Mostly work in a terminal (20)");
    expect(text).not.toMatch(/Terminal people/);
  });

  it("stops the build on an unknown chart or quote", () => {
    expect(() => surveyHtml('<survey-chart id="nope"></survey-chart>')).toThrow("nope");
    expect(() => surveyMarkdown('<survey-quote id="nope"></survey-quote>')).toThrow("nope");
  });
});

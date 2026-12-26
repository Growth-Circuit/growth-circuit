import type { SurveyChart, SurveyGroup } from "../data/ai-survey";

export function answersFor(chart: SurveyChart, group: SurveyGroup) {
  const answers = chart.answers[group];
  if (!answers) throw new Error(`"${chart.title}" has no answers for ${group}.`);
  return answers;
}

/** Percentages for groups of 16 or more. Smaller groups show the count, because one person moves them too much. */
export function answerLabel(chart: SurveyChart, group: SurveyGroup, index: number) {
  const { people, counts } = answersFor(chart, group);
  return chart.showCounts || people < 16 ? `${counts[index]} of ${people}` : `${Math.round((100 * counts[index]) / people)}%`;
}

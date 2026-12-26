import { surveyCharts, surveyGroups, surveyQuotes, type SurveyChart, type SurveyGroup } from "../data/ai-survey";
import { communityMemberById, communityMemberHref } from "../data/community-members";
import { answerLabel, answersFor } from "./survey-labels";

const chartTag = /<survey-chart id="([^"]*)"><\/survey-chart>/g;
const quoteTag = /<survey-quote id="([^"]*)"><\/survey-quote>/g;

function escapeHtml(text: string) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function chartById(id: string) {
  const chart = surveyCharts[id];
  if (!chart) throw new Error(`Unknown survey chart "${id}". Add it to src/data/ai-survey.ts.`);
  return chart;
}

function quoteById(id: string) {
  const quote = surveyQuotes[id];
  const member = communityMemberById(id);
  if (!quote || !member) throw new Error(`Unknown survey quote "${id}". It needs an entry in src/data/ai-survey.ts and a member with the same id.`);
  return { ...quote, name: member.name, role: [member.role, member.company].filter(Boolean).join(", "), photo: member.photo, href: communityMemberHref(member) };
}

export function chartGroups(chart: SurveyChart) {
  return (Object.keys(surveyGroups) as SurveyGroup[]).filter((group) => chart.answers[group]);
}

function tableCaption(chart: SurveyChart) {
  return `${chart.question} Counts of people.`;
}

function chartHtml(id: string) {
  const chart = chartById(id);
  const groups = chartGroups(chart);
  const buttons = groups.map((group, index) => `<button type="button" data-group="${group}" aria-pressed="${index === 0}">${surveyGroups[group].short}</button>`).join("");
  const answers = chart.labels
    .map((label, index) => `<li><button type="button" aria-pressed="false"><b>${answerLabel(chart, "all", index)}</b><span>${escapeHtml(label)}</span></button></li>`)
    .join("");
  const head = groups.map((group) => `<th scope="col">${surveyGroups[group].name} (${answersFor(chart, group).people})</th>`).join("");
  const rows = chart.labels
    .map((label, index) => `<tr><th scope="row">${escapeHtml(label)}</th>${groups.map((group) => `<td>${answersFor(chart, group).counts[index]}</td>`).join("")}</tr>`)
    .join("");
  return `<figure class="flow" id="chart-${id}" data-chart="${id}"><h3>${escapeHtml(chart.title)}</h3><p class="note">${escapeHtml(chart.question)}</p><div class="groups" role="group" aria-label="Show answers from">${buttons}</div>${chart.note ? `<p class="note">${escapeHtml(chart.note)}</p>` : ""}<div class="fan"><svg aria-hidden="true"></svg><ul>${answers}</ul></div><p class="say" aria-live="polite">Tap an answer to follow its stream.</p><details class="numbers"><summary>See every number</summary><div class="scroll"><table><caption>${escapeHtml(tableCaption(chart))}</caption><thead><tr><th scope="col">Answer</th>${head}</tr></thead><tbody>${rows}</tbody></table></div></details></figure>`;
}

function quoteHtml(id: string) {
  const quote = quoteById(id);
  const { count, people, label } = quote.proof;
  const text = escapeHtml(quote.text).replace(/\*(.+?)\*/, "<mark>$1</mark>");
  const name = quote.href ? `<a href="${escapeHtml(quote.href)}">${quote.name}</a>` : quote.name;
  const source = quote.video ? `<a class="clip" href="${escapeHtml(quote.video.url)}">Watch at ${quote.video.time}</a>` : `<span class="source">From the survey</span>`;
  const dots = Array.from({ length: people }, (_, index) => (index < count ? '<i class="on"></i>' : "<i></i>")).join("");
  const number = people === 40 ? `${Math.round((100 * count) / people)}%` : `${count} of ${people}`;
  return `<figure class="quote"><blockquote><p>“${text}”</p></blockquote><figcaption><img src="${quote.photo}" alt="${quote.name}" width="56" height="56" loading="lazy" decoding="async"><span><strong>${name}</strong><span>${escapeHtml(quote.role)}</span></span>${source}</figcaption><div class="proof"><button type="button" aria-expanded="false"><b>${number}</b><span>${escapeHtml(label)}</span></button><div class="dots" aria-hidden="true"><div>${dots}</div></div></div></figure>`;
}

/** Swaps the survey tags in a rendered post for charts and quotes. Everything is in the HTML before any script runs. */
export function surveyHtml(html: string) {
  return html.replace(chartTag, (_, id) => chartHtml(id)).replace(quoteTag, (_, id) => quoteHtml(id));
}

/** Tables get quoted on their own, so their columns can't rely on the page to explain "terminal people". */
const tableGroups: Partial<Record<SurveyGroup, string>> = { term: "Mostly work in a terminal", chat: "Mostly work in a chat app" };

/** The same charts and quotes as Markdown tables and blockquotes, for the `.md` copy of the post. */
export function surveyMarkdown(body: string) {
  return body
    .replace(/^<h2 id="[^"]*">(.*?)<\/h2>$/gm, "## $1")
    .replace(/<div class="split">[\s\S]*?<\/div>/g, (block) => block.replace(/^- \*\*(.+?)\*\*/gm, "- **$1:**"))
    .replace(chartTag, (_, id) => {
      const chart = chartById(id);
      const groups = chartGroups(chart);
      const row = (cells: Array<string | number>) => `| ${cells.join(" | ")} |`;
      return [
        `### ${chart.title}`,
        "",
        tableCaption(chart),
        "",
        row(["Answer", ...groups.map((group) => `${tableGroups[group] ?? surveyGroups[group].name} (${answersFor(chart, group).people})`)]),
        row(["---", ...groups.map(() => "---")]),
        ...chart.labels.map((label, index) => row([label, ...groups.map((group) => {
          const count = answersFor(chart, group).counts[index];
          return group === "all" && !chart.showCounts ? `${count} (${answerLabel(chart, group, index)})` : count;
        })])),
      ].join("\n");
    })
    .replace(quoteTag, (_, id) => {
      const quote = quoteById(id);
      return `> "${quote.text.replaceAll("*", "")}"\n>\n> ${quote.name}, ${quote.role}${quote.video ? ` ([watch at ${quote.video.time}](${quote.video.url}))` : " (survey response)"}`;
    });
}

export function surveyMeasures() {
  return Object.values(surveyCharts).map((chart) => {
    const { people, counts } = answersFor(chart, "all");
    return { name: chart.question, value: chart.labels.map((label, index) => `${label}: ${counts[index]} of ${people}`).join("; ") };
  });
}

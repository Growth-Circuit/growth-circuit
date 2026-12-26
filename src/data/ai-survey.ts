/**
 * Numbers and quotes behind /blog/how-ai-pilled-marketers-use-ai.
 * Counts only, from the 40 survey answers left after cleaning. The post's Markdown places them with
 * <survey-chart id="..."> and <survey-quote id="...">, and src/lib/ai-survey.ts turns those into the page and the .md copy.
 */
export const surveyGroups = {
  all: { name: "Everyone", short: "Everyone" },
  term: { name: "Terminal people", short: "Terminal" },
  chat: { name: "Chat app people", short: "Chat app" },
  lead: { name: "Team leads and founders", short: "Team leads" },
  ic: { name: "Non-managers", short: "Non-managers" },
} as const;

export type SurveyGroup = keyof typeof surveyGroups;

export type SurveyChart = {
  title: string;
  question: string;
  /** Extra line for readers who need a term explained. */
  note?: string;
  pickSeveral?: boolean;
  /** Small groups, shown as "10 of 20" instead of a percentage. */
  showCounts?: boolean;
  labels: string[];
  /** Answers the title is about. They get the warm color. */
  highlight: number[];
  /** Number of people who answered, then the count for each label. */
  answers: Partial<Record<SurveyGroup, { people: number; counts: number[] }>>;
};

export const surveyCharts: Record<string, SurveyChart> = {
  type: {
    title: "60% already run agents on a schedule",
    question: "What type of AI user are you?",
    note: "Terminal and Chat app mean where people do most of their AI work.",
    labels: [
      "Run agents on a schedule",
      "Build tools or automations",
      "Reuse saved prompts",
      "Mostly ask a chatbot questions",
    ],
    highlight: [0],
    answers: {
      all: { people: 40, counts: [24, 13, 2, 1] },
      term: { people: 20, counts: [16, 4, 0, 0] },
      chat: { people: 16, counts: [8, 5, 2, 1] },
      lead: { people: 23, counts: [15, 6, 1, 1] },
      ic: { people: 17, counts: [9, 7, 1, 0] },
    },
  },
  uses: {
    title: "Building tools beats writing copy by more than three to one",
    question: "What do you use AI for most? Pick up to three.",
    pickSeveral: true,
    labels: [
      "Building tools or automations",
      "Data and analysis",
      "Strategy and planning",
      "Research",
      "Writing copy",
      "Images, video or creative",
      "Summarizing meetings or docs",
    ],
    highlight: [0, 4],
    answers: {
      all: { people: 40, counts: [32, 25, 18, 16, 10, 9, 8] },
      term: { people: 20, counts: [20, 13, 8, 6, 3, 6, 2] },
      chat: { people: 16, counts: [8, 9, 8, 10, 5, 2, 6] },
      lead: { people: 23, counts: [17, 16, 10, 11, 4, 5, 4] },
      ic: { people: 17, counts: [15, 9, 8, 5, 6, 4, 4] },
    },
  },
  work: {
    title: "Half do most of their AI work in a coding agent or terminal",
    question: "Where does most of your AI work happen?",
    labels: [
      "Coding agent or terminal",
      "Chat app",
      "AI built into other tools",
      "Workflow builder (Clay, n8n, Zapier)",
      "Own scripts or the API",
    ],
    highlight: [0],
    answers: {
      all: { people: 40, counts: [20, 16, 2, 1, 1] },
      term: { people: 20, counts: [20, 0, 0, 0, 0] },
      chat: { people: 16, counts: [0, 16, 0, 0, 0] },
      lead: { people: 23, counts: [12, 10, 1, 0, 0] },
      ic: { people: 17, counts: [8, 6, 1, 1, 1] },
    },
  },
  model: {
    title: "Claude is the go-to model for 78%",
    question: "Which family of models do you use most often?",
    labels: [
      "Claude (Anthropic)",
      "GPT (OpenAI)",
      "Grok (xAI)",
      "Gemini (Google)",
    ],
    highlight: [0],
    answers: {
      all: { people: 40, counts: [31, 6, 3, 0] },
      term: { people: 20, counts: [17, 2, 1, 0] },
      chat: { people: 16, counts: [11, 3, 2, 0] },
      lead: { people: 23, counts: [20, 2, 1, 0] },
      ic: { people: 17, counts: [11, 4, 2, 0] },
    },
  },
  builder: {
    title: "Nearly three in four people on teams have an AI builder",
    question: "Does your team have someone whose job is building AI tools and workflows?",
    labels: [
      "Yes, and it's me",
      "Yes, someone else",
      "Not yet, but we plan to",
      "No",
    ],
    highlight: [0, 1],
    answers: {
      all: { people: 34, counts: [17, 8, 2, 7] },
      term: { people: 19, counts: [10, 3, 2, 4] },
      chat: { people: 11, counts: [5, 4, 0, 2] },
      lead: { people: 20, counts: [11, 6, 1, 2] },
      ic: { people: 14, counts: [6, 2, 1, 5] },
    },
  },
  hire: {
    title: "17 of 20 team leads hired fewer people or cut headcount",
    question: "Has AI changed your team's hiring or headcount in the last year?",
    showCounts: true,
    labels: [
      "Hired fewer people than planned",
      "Reduced headcount",
      "No change",
      "Hired more people",
    ],
    highlight: [0, 1],
    answers: {
      all: { people: 20, counts: [10, 7, 3, 0] },
      term: { people: 11, counts: [4, 5, 2, 0] },
      chat: { people: 8, counts: [5, 2, 1, 0] },
    },
  },
  agent: {
    title: "70% use a personal AI agent",
    question: "Do you use a personal AI agent that takes actions for you?",
    labels: [
      "Yes, for work and personal tasks",
      "Yes, for personal tasks only",
      "Yes, for work only",
      "No, I don't trust it with my accounts",
      "I tried one and stopped",
      "No, but I want to",
    ],
    highlight: [0, 1, 2],
    answers: {
      all: { people: 40, counts: [20, 6, 2, 7, 3, 2] },
      term: { people: 20, counts: [9, 5, 1, 3, 1, 1] },
      chat: { people: 16, counts: [9, 1, 0, 4, 1, 1] },
      lead: { people: 23, counts: [14, 2, 1, 5, 0, 1] },
      ic: { people: 17, counts: [6, 4, 1, 2, 3, 1] },
    },
  },
  press: {
    title: "75% feel much more pressure to use AI than a year ago",
    question: "Compared to a year ago, how much pressure do you feel to use AI in your work?",
    labels: [
      "Much less",
      "Somewhat less",
      "About the same",
      "Somewhat more",
      "Much more",
    ],
    highlight: [4],
    answers: {
      all: { people: 40, counts: [1, 0, 5, 4, 30] },
      term: { people: 20, counts: [0, 0, 0, 1, 19] },
      chat: { people: 16, counts: [1, 0, 5, 2, 8] },
      lead: { people: 23, counts: [0, 0, 4, 1, 18] },
      ic: { people: 17, counts: [1, 0, 1, 3, 12] },
    },
  },
  opt: {
    title: "60% are optimistic about their careers",
    question: "How optimistic are you about the future of your career?",
    labels: [
      "1, very pessimistic",
      "2",
      "3",
      "4",
      "5, very optimistic",
    ],
    highlight: [3, 4],
    answers: {
      all: { people: 40, counts: [1, 4, 11, 14, 10] },
      term: { people: 20, counts: [1, 2, 5, 7, 5] },
      chat: { people: 16, counts: [0, 1, 4, 6, 5] },
      lead: { people: 23, counts: [0, 3, 6, 7, 7] },
      ic: { people: 17, counts: [1, 1, 5, 7, 3] },
    },
  },
};

export type SurveyQuote = {
  /** Asterisks mark the phrase that gets the highlight. */
  text: string;
  /** Leave out for quotes that came from the survey. */
  video?: { url: string; time: string };
  /** The survey number shown under the quote. */
  proof: { count: number; people: number; label: string };
};

/** Keyed by member id, which supplies the name, role, photo and link. */
export const surveyQuotes: Record<string, SurveyQuote> = {
  "luke-harries": {
    text: "Copywriting tools were actually *best at the ideas* for the copywriting rather than the final text. I rarely read AI copy where I'm like, 'This is great.'",
    video: { url: "https://www.youtube.com/watch?v=P-BuXyQZMi4&t=1987", time: "33:07" },
    proof: { count: 10, people: 40, label: "of people surveyed use AI most for writing copy" },
  },
  "matt-henderson": {
    text: "Building tooling, building skills, updating our website with AI. Things that I can do to help smooth some of the processes out or *eliminate some of the frustrations* that we have as a team that are just in our way.",
    video: { url: "https://www.youtube.com/watch?v=ZwfYEf_SqAk&t=807", time: "13:27" },
    proof: { count: 32, people: 40, label: "of people surveyed use AI most for building tools" },
  },
  "aaron-lu": {
    text: "What I think the future holds for us is the ability to discern *when you actually need an agent* to do the work versus when you want to run a cron job or script.",
    video: { url: "https://www.youtube.com/watch?v=ZsGuZl-IwIs&t=803", time: "13:23" },
    proof: { count: 24, people: 40, label: "of people surveyed run agents on a schedule" },
  },
  "ravish-agrawal": {
    text: "Every tool I use, I have actually *stopped using them in their UI.*",
    video: { url: "https://www.youtube.com/watch?v=XBTE3GyD7GU&t=307", time: "5:07" },
    proof: { count: 20, people: 40, label: "of people surveyed work mostly in a coding agent or terminal" },
  },
  "matt-swulinski": {
    text: "*Claude Code in the terminal* is where all of this starts.",
    video: { url: "https://www.youtube.com/watch?v=T8o96yHj0WU&t=537", time: "8:57" },
    proof: { count: 31, people: 40, label: "of people surveyed use Claude most often" },
  },
  "vaidehi-patel": {
    text: "Building something is the easy part to show off, but *getting people to use it on a random Tuesday* is the real challenge.",
    proof: { count: 25, people: 34, label: "of people on teams have an AI builder" },
  },
  "lucy-hoyle": {
    text: "We'd been using a shared Google Drive, but then you have *version control issues.* If someone updates a skill, you've got to update it again.",
    video: { url: "https://www.youtube.com/watch?v=0ledpRF5LTI&t=855", time: "14:15" },
    proof: { count: 16, people: 34, label: "of people on teams keep prompts in a repo with version control" },
  },
  "cheryl-wolf": {
    text: "*Headcount is no longer the constraint* on what a marketing team can run. Every program I used to be blocked on for lack of hands, like event ops, exec outreach, and follow-up, I unblocked by building for the operational layer.",
    proof: { count: 17, people: 20, label: "team leads hired fewer people or cut headcount" },
  },
  "reema-batta": {
    text: "Fundamentally, marketing engineers are *systems thinkers* who can think end to end on how to solve multiple parallel problems at scale.",
    video: { url: "https://www.youtube.com/watch?v=tYCdY1fIeDY&t=420", time: "7:00" },
    proof: { count: 17, people: 34, label: "of people on teams say they're the AI builder" },
  },
  "maddy-osman": {
    text: "As an editor, *I'm still the tastemaker* for our brand voice and positioning, but now I'm also translating the AI workflows I built for myself into ones other writers and marketers can adopt without friction.",
    proof: { count: 32, people: 40, label: "of people surveyed use AI most for building tools" },
  },
  "sam-richard": {
    text: "*It's rude from a manners perspective* to just give someone very obviously AI-generated outputs without QA-ing them, double-checking them, and adding your own personal element to it.",
    video: { url: "https://www.youtube.com/watch?v=x11ggQ59DAE&t=1883", time: "31:23" },
    proof: { count: 10, people: 40, label: "of people surveyed use AI most for writing copy" },
  },
  "nicole-alonso": {
    text: "I no longer know my own capacity. The limiting factor used to be hours. Now, it's more about *cognitive bandwidth:* how many experiments, projects, and workflows I can manage at once.",
    proof: { count: 30, people: 40, label: "of people surveyed feel much more pressure to use AI" },
  },
  "aalap-tanna": {
    text: "A one-person company used to be limited by how much one person could do in a day. Now it is limited mostly by that person's *curiosity and judgment.*",
    proof: { count: 24, people: 40, label: "of people surveyed are optimistic about their careers" },
  },
};

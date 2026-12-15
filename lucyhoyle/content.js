const circuit = "https://growthcircuit.club";
const linkedin = "https://www.linkedin.com/in/lucyjanehoyle/";

export const person = {
  name: "Lucy Hoyle",
  url: "https://lucyhoyle.com/",
  jobTitle: "Senior Content Engineer",
  employer: "Carta",
  location: "Brooklyn",
  coFounderOf: "Growth Circuit",
};

export const copy = {
  tagline: "Content engineer & community builder",
  map: "Town map",
  edit: "Edit avatar",
  create: "Create your avatar",
  start: "Explore as Lucy",
  looks: "Choose a starting look",
  shuffle: "Surprise me",
  turn: "Turn around",
  original: "Original",
  save: "Let’s explore",
  walk: "Scroll to walk",
  swipe: "Swipe to walk",
  back: "Back to the start",
  music: "Town music",
  close: "Close",
  help: "How to explore",
  welcome: "Welcome to my little town!",
  instructions: "Scroll, swipe or use ↑ and ↓ to walk. Pick any sign or doorway to go inside. You can also use ← and → to visit the nearest shops, or the town map to go anywhere.",
  inspiration: "The street behind the town",
  return: "Back to the street",
  about: "About me",
  library: "Library",
  theatre: "Theatre",
  cafe: "Café",
  workshop: "Workshop",
};

export const rooms = {
  about: {
    title: "Hi, I’m Lucy!",
    description: `I’m a ${person.jobTitle} at ${person.employer}, based in ${person.location}. I co-founded ${person.coFounderOf} with Nick Lafferty so people building tools for marketing could meet and learn from each other.`,
    links: [
      { label: "Find me on LinkedIn", url: linkedin },
      { label: "My Growth Circuit profile", url: `${circuit}/people/lucy-jane-hoyle` },
    ],
  },
  library: {
    title: "Writing",
    description: "A few things I’ve written and co-written, from new roles in growth to the experiments people bring to our Friday Show & Tell.",
    links: [
      { label: "The best jobs in growth and marketing", url: `${circuit}/jobs/2026-11-03` },
      { label: "Job roundups, outreach and an AI editor", url: `${circuit}/blog/show-and-tell-job-roundups-visitor-outreach-ai-editing` },
      { label: "Proactive agents and agent marketing", url: `${circuit}/blog/show-and-tell-proactive-agents` },
    ],
  },
  theatre: {
    title: "Speaking",
    description: "How do you share AI tools across a whole marketing team? On the Growth Circuit podcast I talked about what happened when our collection of Claude skills outgrew a shared Google Drive.",
    links: [
      { label: "Watch the conversation on YouTube", url: "https://www.youtube.com/watch?v=0ledpRF5LTI&t=855" },
      { label: "Read the AI survey behind the episode", url: `${circuit}/blog/how-ai-pilled-marketers-use-ai` },
      { label: "Invite me to speak", url: linkedin },
    ],
  },
  cafe: {
    title: "Community",
    description: "Grab a matcha and come meet the people at Growth Circuit. We host events in New York and get together online on Fridays to show each other what we’re building.",
    links: [
      { label: "Find a gathering", url: `${circuit}/events` },
      { label: "Meet the members", url: `${circuit}/people` },
      { label: "Join Growth Circuit", url: `${circuit}/apply` },
    ],
  },
  workshop: {
    title: "Projects",
    description: "I build spaces for marketing engineers to find one another, share their work and discover their next role. Here are a few places to start.",
    links: [
      { label: "Growth Circuit · the community", url: circuit },
      { label: "The marketing jobs newsletter", url: `${circuit}/newsletter?type=jobs` },
      { label: "The NYC events newsletter", url: `${circuit}/newsletter` },
    ],
  },
};

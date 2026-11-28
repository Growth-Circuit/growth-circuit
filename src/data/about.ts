export const ABOUT_PATH = "/about";
export const ABOUT_TITLE = "About Growth Circuit";
export const ABOUT_DESCRIPTION =
  "Growth Circuit is a global community of marketing engineers, started by Nick Lafferty (Profound) and Lucy Hoyle (Carta) as a place to gather talented builders in marketing and growth.";
export const ABOUT_LLMS_DESCRIPTION = "who runs Growth Circuit and what it does";

export interface AboutPartText {
  kind: "text";
  value: string;
}

export interface AboutPartStrong {
  kind: "strong";
  value: string;
}

export interface AboutPartLink {
  kind: "link";
  label: string;
  href: string;
}

export type AboutPart = AboutPartText | AboutPartStrong | AboutPartLink;

export interface AboutParagraph {
  type: "p";
  parts: AboutPart[];
}

export interface AboutList {
  type: "ul" | "ol";
  items: AboutPart[][];
}

export type AboutBlock = AboutParagraph | AboutList;

export interface AboutSection {
  heading: string;
  blocks: AboutBlock[];
}

export interface AboutFaqItem {
  question: string;
  answer: string;
}

export interface AboutFounder {
  name: string;
  role: string;
  jobTitle: string;
  worksFor: string;
  href: string;
  url?: string;
  sameAs: string[];
  photo: string;
}

const lucyRole = "Senior Content Engineer Carta";
const nickRole = "Founding Marketing Engineer at Profound";

export const aboutFounders: AboutFounder[] = [
  {
    name: "Lucy Hoyle",
    role: lucyRole,
    jobTitle: "Senior Content Engineer",
    worksFor: "Carta",
    href: "https://www.linkedin.com/in/lucyjanehoyle/",
    sameAs: ["https://www.linkedin.com/in/lucyjanehoyle/"],
    photo: "/community/members/lucy-hoyle.png",
  },
  {
    name: "Nick Lafferty",
    role: nickRole,
    jobTitle: "Founding Marketing Engineer",
    worksFor: "Profound",
    href: "https://nicklafferty.com",
    url: "https://nicklafferty.com",
    sameAs: ["https://nicklafferty.com", "https://www.linkedin.com/in/nicklafferty/"],
    photo: "/community/members/nick-lafferty.jpeg",
  },
];

function text(value: string): AboutPartText {
  return { kind: "text", value };
}

function strong(value: string): AboutPartStrong {
  return { kind: "strong", value };
}

function link(label: string, href: string): AboutPartLink {
  return { kind: "link", label, href };
}

export const aboutIntro: AboutPart[][] = [
  [
    text("Growth Circuit is a community of marketing engineers to share what they're building and learn from each other. Created by "),
    link("Lucy Hoyle", "https://www.linkedin.com/in/lucyjanehoyle/"),
    text(` (${lucyRole}) and `),
    link("Nick Lafferty", "https://nicklafferty.com"),
    text(` (${nickRole})`),
  ],
  [
    text("Nick and Lucy started Growth Circuit in New York City in September 2026 with the goal of bringing marketing engineers together. They host in-person events in their Brooklyn home in Park Slope, run a "),
    link("newsletter", "/newsletter"),
    text(" curating "),
    link("weekly events in NYC", "/events"),
    text(" and marketing engineer jobs"),
  ],
  [
    text("Marketers who build tools and systems at their companies are often the only one like them on the team. People were building on their own, and they wanted to meet other people like them."),
  ],
];

export const aboutSections: AboutSection[] = [
  {
    heading: "What Growth Circuit Does",
    blocks: [
      {
        type: "ul",
        items: [
          [
            strong("Big NYC events."),
            text(" In person, public events ranging from 30 to 100 people. Our Launch Party in Park Slope on Sep 13, 2026 had 39 people register, our next House Party on Oct 11 sold out all 40 RSVPs, and Friendsgiving hosted about 20 people on Nov 15."),
          ],
          [
            strong("Show & Tell."),
            text(" A casual online session where people get 5 minutes to show something they built with AI, whether it's half baked or finished, and talk through what's working. No sales pitches."),
          ],
          [
            strong("Good Friends Run Club."),
            text(" Fridays at 7am at Grand Army Plaza in Prospect Park."),
          ],
          [
            strong("The newsletter."),
            text(" A short weekly email from Nick and Lucy with five NYC events worth leaving the apartment for. It's free, and every issue since Sep 21, 2026 is "),
            link("archived", "/newsletter"),
            text("."),
          ],
        ],
      },
      {
        type: "p",
        parts: [
          text("Every event is on our "),
          link("Luma calendar", "https://luma.com/growth-circuit"),
          text(" and on the "),
          link("events page", "/events"),
          text("."),
        ],
      },
    ],
  },
  {
    heading: "Who Growth Circuit is for",
    blocks: [
      {
        type: "p",
        parts: [
          text("Growth Circuit is for Marketers who build: marketing engineers, growth operators, GTM engineers and people who do the growth and marketing work themselves, mostly at B2B product companies. Most of our events are focused on NYC, but you don't need to live here to join."),
        ],
      },
    ],
  },
  {
    heading: "How to join",
    blocks: [
      {
        type: "ol",
        items: [
          [link("Subscribe to the newsletter", "/newsletter"), text(".")],
          [text("Come to one of our events.")],
        ],
      },
    ],
  },
];

/** Visible FAQ. About FAQPage JSON-LD is built from this list. */
export const aboutFaq: AboutFaqItem[] = [
  {
    question: "What is Growth Circuit?",
    answer: "A place for marketers who build, marketing engineers, to share what they're building and learn from each other. It started in New York, and it runs public events, online Show & Tells, a weekly newsletter and small invite-only dinners.",
  },
  {
    question: "Why does Growth Circuit exist?",
    answer: "Because marketers who build are often the only one like them at their company. They didn't have a place to share what they're working on and learn from each other. Nick and Lucy started Growth Circuit to be that place.",
  },
  {
    question: "What is a marketing engineer?",
    answer: "A marketer who builds tools and systems.",
  },
  {
    question: "Who runs it?",
    answer: "Nick Lafferty and Lucy Hoyle.",
  },
  {
    question: "Do I have to live in New York?",
    answer: "No. The in-person events are in NYC, but Show & Tell is online. If you're outside NYC, applying adds you to the global waitlist.",
  },
  {
    question: "What happens at Show & Tell?",
    answer: "People each get 5 minutes to demo something they built with AI. It can be a half baked idea or something finished. It's remote, there are no sales pitches, and nobody has to present.",
  },
  {
    question: "How do I get invited to the supper club?",
    answer: "Come to a public event. Nick and Lucy invite people they've met there.",
  },
];

export function aboutPartPlain(part: AboutPart) {
  return part.kind === "link" ? part.label : part.value;
}

export function aboutPartsPlain(parts: AboutPart[]) {
  return parts.map(aboutPartPlain).join("");
}

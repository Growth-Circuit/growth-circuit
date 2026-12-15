/**
 * People named on a blog post who are not in `featured-community.ts` and
 * do not have a `src/content/members` profile.
 *
 * A profile in `src/content/members` requires a GitHub username (`github`
 * is the filename, the `/people/<github>` route, and the avatar fallback)
 * plus a bio. None of these people supplied a GitHub handle, so they are
 * not profiles: inventing one would publish a `/people` page, a sitemap
 * URL, and a GitHub avatar for an account they may not have. Posts link
 * them straight to the LinkedIn URL below.
 *
 * Only the fields Nick supplied are stored. No bio, and no company or role
 * when none was given. Photos are the cropped headshots he provided, served
 * from `public/community/members/` like the homepage cards.
 */
export type BlogAttendee = {
  id: string;
  name: string;
  initials: string;
  linkedin: string;
  photo: string;
  role?: string;
  company?: string;
};

export const blogAttendees: BlogAttendee[] = [
  {
    id: "andy-dabinett",
    name: "Andy Dabinett",
    initials: "AD",
    photo: "/community/members/andy-dabinett.jpg",
    role: "Technical PM",
    company: "Brand Networks",
    linkedin: "https://www.linkedin.com/in/andy-dabinett",
  },
  {
    id: "david-ronen",
    name: "David Ronen",
    initials: "DR",
    photo: "/community/members/david-ronen.jpg",
    role: "Agentic Growth Architect",
    linkedin: "https://www.linkedin.com/in/david-ronen",
  },
  {
    id: "rohit-khanna",
    name: "Rohit Khanna",
    initials: "RK",
    photo: "/community/members/rohit-khanna.jpg",
    role: "Founder",
    company: "BodhiMinds.ai",
    linkedin: "https://www.linkedin.com/in/rohitkkhanna",
  },
  {
    id: "will-leatherman",
    name: "Will Leatherman",
    initials: "WL",
    photo: "/community/members/will-leatherman.jpg",
    role: "Founder",
    company: "Catalyst Content",
    linkedin: "https://www.linkedin.com/in/willleatherman",
  },
  {
    id: "felicia-baskin",
    name: "Felicia Baskin",
    initials: "FB",
    photo: "/community/members/felicia-baskin.jpg",
    role: "Content and SEO leader",
    linkedin: "https://www.linkedin.com/in/feliciabaskin",
  },
  {
    id: "daphne-earp-hoppenot",
    name: "Daphne Earp Hoppenot",
    initials: "DH",
    photo: "/community/members/daphne-earp-hoppenot.jpg",
    role: "Founder",
    company: "Gravot GTM",
    linkedin: "https://www.linkedin.com/in/daphneearp",
  },
  {
    id: "hayley-brunetto",
    name: "Hayley Brunetto",
    initials: "HB",
    photo: "/community/members/hayley-brunetto.jpg",
    linkedin: "https://www.linkedin.com/in/hayley-brunetto/",
  },
  // People quoted in the AI survey post (how-ai-pilled-marketers-use-ai).
  // Survey respondents: name, role, and company from their survey answers,
  // LinkedIn URLs and headshots from Nick. Podcast guests: role and company
  // as shown on their quote cards, LinkedIn URLs from the Marketing Engineer
  // Podcast show notes (Matt Henderson's from Nick), headshots cropped from
  // the quote card photos.
  {
    id: "luke-harries",
    name: "Luke Harries",
    initials: "LH",
    photo: "/community/members/luke-harries.jpg",
    role: "Head of Growth",
    company: "ElevenLabs",
    linkedin: "https://www.linkedin.com/in/luke-harries/",
  },
  {
    id: "matt-henderson",
    name: "Matt Henderson",
    initials: "MH",
    photo: "/community/members/matt-henderson.jpg",
    role: "Director of Growth",
    company: "Sentry",
    linkedin: "https://www.linkedin.com/in/matthewjhenderson/",
  },
  {
    id: "aaron-lu",
    name: "Aaron Lu",
    initials: "AL",
    photo: "/community/members/aaron-lu.jpg",
    role: "Growth Engineering Manager",
    company: "SpaceX Super Intelligence",
    linkedin: "https://www.linkedin.com/in/aaron-lu/",
  },
  {
    id: "ravish-agrawal",
    name: "Ravish Agrawal",
    initials: "RA",
    photo: "/community/members/ravish-agrawal.jpg",
    role: "Head of Growth Marketing",
    company: "Gamma",
    linkedin: "https://www.linkedin.com/in/ravishagrawal",
  },
  {
    id: "matt-swulinski",
    name: "Matt Swulinski",
    initials: "MS",
    photo: "/community/members/matt-swulinski.jpg",
    role: "Head of Growth",
    company: "Viktor",
    linkedin: "https://www.linkedin.com/in/mswulinski/",
  },
  {
    id: "vaidehi-patel",
    name: "Vaidehi Patel",
    initials: "VP",
    photo: "/community/members/vaidehi-patel.jpg",
    role: "AI Implementation Specialist",
    company: "LaunchSquad",
    linkedin: "https://www.linkedin.com/in/vaidehirpatel/",
  },
  {
    id: "reema-batta",
    name: "Reema Batta",
    initials: "RB",
    photo: "/community/members/reema-batta.jpg",
    role: "VP of Growth Marketing",
    company: "Figma",
    linkedin: "https://www.linkedin.com/in/reema-batta/",
  },
  {
    id: "maddy-osman",
    name: "Maddy Osman",
    initials: "MO",
    photo: "/community/members/maddy-osman.jpg",
    role: "Sr Content Marketing Manager",
    company: "DigitalOcean",
    linkedin: "https://www.linkedin.com/in/madelineosman/",
  },
  {
    id: "sam-richard",
    name: "Sam Richard",
    initials: "SR",
    photo: "/community/members/sam-richard.jpg",
    role: "Chief Revenue Officer",
    company: "ngrok",
    linkedin: "https://www.linkedin.com/in/sam-crowell-richard/",
  },
  {
    id: "nicole-alonso",
    name: "Nicole Alonso",
    initials: "NA",
    photo: "/community/members/nicole-alonso.jpg",
    role: "Head of Growth",
    company: "Windmill",
    linkedin: "https://www.linkedin.com/in/nicole-alonso/",
  },
  {
    id: "aalap-tanna",
    name: "Aalap Tanna",
    initials: "AT",
    photo: "/community/members/aalap-tanna.jpg",
    role: "Founder and CEO",
    company: "Word Force",
    linkedin: "https://www.linkedin.com/in/aalaptanna/",
  },
];

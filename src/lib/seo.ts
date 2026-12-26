import type { Thread } from "@/data/forum";
import type { CommunityPostView, CommunityReplyView } from "@/lib/community";

const siteUrl = import.meta.env.PUBLIC_SITE_URL || "https://growthcircuit.club";

export const SITE_DESCRIPTION =
  "Growth Circuit is a global community of marketing engineers, started by Nick Lafferty (Profound) and Lucy Hoyle (Carta) as a place to gather talented builders in marketing and growth.";

/** Square 800x800 PNG of the header mark (`/growth-circuit-icon.svg`). */
const organizationLogoPath = "/growth-circuit-icon-800.png";

export const ORGANIZATION_SAME_AS = [
  "https://www.linkedin.com/company/growth-circuit-nyc",
  "https://luma.com/growth-circuit",
];

export function canonical(pathname: string) {
  return new URL(pathname, siteUrl).toString();
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Growth Circuit",
    url: siteUrl,
    description: SITE_DESCRIPTION,
    disambiguatingDescription:
      "Growth Circuit at growthcircuit.club is the NYC marketing engineers community. It is a separate organization from the startup accelerator at growthcircuit.co. Find upcoming community events and RSVP through its Luma calendar at https://luma.com/growth-circuit.",
    logo: canonical(organizationLogoPath),
    sameAs: ORGANIZATION_SAME_AS,
    foundingDate: "2026",
    slogan: "Meet the people building growth systems",
    founder: [
      {
        "@type": "Person",
        name: "Nick Lafferty",
        sameAs: "https://www.linkedin.com/in/nicklafferty/",
      },
      {
        "@type": "Person",
        name: "Lucy Hoyle",
        sameAs: "https://www.linkedin.com/in/lucyjanehoyle",
      },
    ],
  };
}

export function websiteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Growth Circuit",
    url: siteUrl,
    description: SITE_DESCRIPTION,
  };
}

const growthCircuitOrganization = {
  "@type": "Organization" as const,
  name: "Growth Circuit",
  url: siteUrl,
};

export function aboutPageJsonLd(page: { name: string; description: string; path: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    url: canonical(page.path),
    name: page.name,
    description: page.description,
    about: growthCircuitOrganization,
    mainEntity: { ...growthCircuitOrganization },
  };
}

export function personJsonLd(person: {
  name: string;
  jobTitle: string;
  worksFor: string;
  url?: string;
  sameAs: readonly string[];
  image: string;
}) {
  const image = person.image.startsWith("http") ? person.image : canonical(person.image);
  return {
    "@context": "https://schema.org",
    "@type": "Person",
    name: person.name,
    jobTitle: person.jobTitle,
    worksFor: {
      "@type": "Organization",
      name: person.worksFor,
    },
    image,
    sameAs: [...person.sameAs],
    ...(person.url ? { url: person.url } : {}),
  };
}

export function threadJsonLd(thread: Thread) {
  const url = canonical(
    thread.type === "question" ? `/questions/${thread.slug}` : `/builds/${thread.slug}`,
  );

  if (thread.type === "question") {
    return {
      "@context": "https://schema.org",
      "@type": "QAPage",
      mainEntity: {
        "@type": "Question",
        name: thread.title,
        text: thread.body,
        answerCount: thread.replies,
        upvoteCount: thread.score,
        datePublished: thread.createdAt,
        dateModified: thread.updatedAt,
        url,
        author: {
          "@type": "Person",
          name: thread.author,
        },
        acceptedAnswer: thread.replyList
          .filter((reply) => reply.accepted)
          .map((reply) => ({
            "@type": "Answer",
            text: reply.body,
            upvoteCount: reply.score,
            author: {
              "@type": "Person",
              name: reply.author,
            },
          }))[0],
        suggestedAnswer: thread.replyList
          .filter((reply) => !reply.accepted)
          .map((reply) => ({
            "@type": "Answer",
            text: reply.body,
            upvoteCount: reply.score,
            author: {
              "@type": "Person",
              name: reply.author,
            },
          })),
      },
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    headline: thread.title,
    text: thread.body,
    datePublished: thread.createdAt,
    dateModified: thread.updatedAt,
    url,
    author: {
      "@type": "Person",
      name: thread.author,
    },
    interactionStatistic: [
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/LikeAction",
        userInteractionCount: thread.score,
      },
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/CommentAction",
        userInteractionCount: thread.replies,
      },
    ],
    comment: thread.replyList.map((reply) => ({
      "@type": "Comment",
      text: reply.body,
      upvoteCount: reply.score,
      author: {
        "@type": "Person",
        name: reply.author,
      },
    })),
  };
}

export function breadcrumbJsonLd(items: Array<{ name: string; path: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: canonical(item.path),
    })),
  };
}

export function communityPostJsonLd(post: CommunityPostView, replies: CommunityReplyView[] = []) {
  if (post.audience !== "public" || post.state !== "published" || post.moderationState !== "visible") return null;
  const url = canonical(`/community/${post.slug}`);
  return {
    "@context": "https://schema.org",
    "@type": "DiscussionForumPosting",
    headline: post.title,
    text: post.bodyMarkdown,
    datePublished: post.publishedAt,
    dateModified: post.updatedAt,
    url,
    author: { "@type": "Person", name: post.authorName },
    interactionStatistic: [
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/LikeAction",
        userInteractionCount: post.score,
      },
      {
        "@type": "InteractionCounter",
        interactionType: "https://schema.org/CommentAction",
        userInteractionCount: post.replyCount,
      },
    ],
    comment: replies.map((reply) => ({
      "@type": "Comment",
      text: reply.bodyMarkdown,
      dateCreated: reply.createdAt,
      author: { "@type": "Person", name: reply.authorName },
    })),
  };
}

export function blogCollectionJsonLd(description: string) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Blog",
    description,
    url: canonical("/blog"),
    isPartOf: {
      "@type": "WebSite",
      name: "Growth Circuit",
      url: siteUrl,
    },
  };
}

export function blogPostingJsonLd(post: {
  title: string;
  description: string;
  publishDate: string;
  updatedDate: string;
  path: string;
  image: string;
  authors: Array<{
    name: string;
    role: string;
    photo: string;
    website?: string;
    linkedin?: string;
  }>;
}) {
  const pageUrl = canonical(post.path);
  const image = post.image.startsWith("http") ? post.image : canonical(post.image);
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.description,
    datePublished: post.publishDate,
    dateModified: post.updatedDate,
    author: post.authors.map((person) => {
      const sameAs = [person.website, person.linkedin].filter((value): value is string => Boolean(value));
      return {
        "@type": "Person",
        name: person.name,
        jobTitle: person.role,
        image: person.photo.startsWith("http") ? person.photo : canonical(person.photo),
        ...(person.website ? { url: person.website } : {}),
        ...(sameAs.length ? { sameAs } : {}),
      };
    }),
    image,
    mainEntityOfPage: pageUrl,
    publisher: {
      "@type": "Organization",
      name: "Growth Circuit",
      url: siteUrl,
    },
  };
}

/** The numbers behind a survey post, so a search engine can read them without the charts. */
export function surveyDatasetJsonLd(survey: {
  name: string;
  description: string;
  path: string;
  dates: string;
  measures: Array<{ name: string; value: string }>;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "Dataset",
    name: survey.name,
    description: survey.description,
    url: canonical(survey.path),
    temporalCoverage: survey.dates,
    creator: { "@type": "Organization", name: "Growth Circuit", url: siteUrl },
    variableMeasured: survey.measures.map((measure) => ({ "@type": "PropertyValue", ...measure })),
  };
}

/**
 * A plain WebPage about a question. Google's QAPage type is for pages where
 * visitors can post answers, so switch to it once public replies open.
 */
export function questionPageJsonLd(page: {
  question: string;
  description: string;
  answer: string;
  publishDate: string;
  updatedDate: string;
  path: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    url: canonical(page.path),
    name: page.question,
    description: page.description,
    datePublished: page.publishDate,
    dateModified: page.updatedDate,
    publisher: growthCircuitOrganization,
    mainEntity: {
      "@type": "Question",
      name: page.question,
      acceptedAnswer: { "@type": "Answer", text: page.answer },
    },
  };
}

export function faqPageJsonLd(items: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}

type ArchiveIssue = {
  title: string;
  description: string;
  publishedAt: string;
  slug: string;
};

function archiveIssueJsonLd(
  issue: ArchiveIssue,
  path: string,
  authors: Array<{ "@type": "Person"; name: string; sameAs: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: issue.title,
    description: issue.description,
    datePublished: issue.publishedAt,
    url: canonical(path),
    author: authors,
    publisher: {
      "@type": "Organization",
      name: "Growth Circuit",
      url: siteUrl,
    },
  };
}

export function newsletterIssueJsonLd(issue: ArchiveIssue) {
  return archiveIssueJsonLd(issue, `/newsletter/${issue.slug}`, [
    {
      "@type": "Person",
      name: "Nick Lafferty",
      sameAs: "https://www.linkedin.com/in/nicklafferty/",
    },
    {
      "@type": "Person",
      name: "Lucy Hoyle",
      sameAs: "https://www.linkedin.com/in/lucyjanehoyle",
    },
  ]);
}

export function jobsIssueJsonLd(issue: ArchiveIssue) {
  return archiveIssueJsonLd(issue, `/jobs/${issue.slug}`, [
    {
      "@type": "Person",
      name: "Lucy Hoyle",
      sameAs: "https://www.linkedin.com/in/lucyjanehoyle",
    },
  ]);
}

export function communityExcerpt(markdown: string, maxLength = 180) {
  const plain = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/[`*_>#~|\[\]()-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > maxLength ? `${plain.slice(0, maxLength - 1).trimEnd()}…` : plain;
}

import { copy, person, rooms } from "./content.js";

// Use topic names instead of the interactive town's building names.
const sections = Object.entries(rooms).map(([key, room]) => {
  const title = key === "about" ? "About" : room.title;
  return { ...room, title, id: title.toLowerCase() };
});

export const profile = { ...person, language: "en", tagline: copy.tagline, sections };

export const structuredData = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  inLanguage: "en",
  mainEntity: {
    "@type": "Person",
    name: person.name,
    url: person.url,
    description: rooms.about.description,
    jobTitle: person.jobTitle,
    worksFor: { "@type": "Organization", name: person.employer },
    homeLocation: { "@type": "Place", name: person.location },
    sameAs: rooms.about.links.map(link => link.url),
  },
};

export const markdown = [
  `# ${person.name}`,
  `> ${copy.tagline}`,
  ...sections.map(({ title, description, links }) => [
    `## ${title}`,
    description,
    links.map(({ label, url }) => `- [${label}](${url})`).join("\n"),
  ].join("\n\n")),
  "## Site",
  `- [HTML profile](${person.url}agents/)\n- [JSON profile](${person.url}profile.json)\n- [Interactive town](${person.url})\n`,
].join("\n\n");

function escape(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
}

export const profileHTML = `
  <header>
    <h1>${escape(person.name)}</h1>
    <p>${escape(copy.tagline)}</p>
  </header>
  ${sections.map(({ id, title, description, links }) => `
    <section id="${id}">
      <h2>${escape(title)}</h2>
      <div>
        <p>${escape(description)}</p>
        <ul>
          ${links.map(({ label, url }) => `<li><a href="${escape(url)}">${escape(label)}</a></li>`).join("\n")}
        </ul>
      </div>
    </section>`).join("")}`;

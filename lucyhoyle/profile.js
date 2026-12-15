import { topics } from "./content.config.js";
import { escape } from "./escape.js";

export function createProfile({ person, rooms }) {
  const sections = Object.entries(rooms).map(([key, room]) => ({
    ...room, id: topics[key], title: key === "about" ? "About" : room.title,
  }));
  const profile = { ...person, language: "en", sections: sections.map(({ html, ...data }) => data) };
  const structuredData = {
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
  const markdown = [
    `# ${person.name}`,
    `> ${person.tagline}`,
    ...sections.map(({ title, description, links }) => [
      `## ${title}`,
      description,
      links.map(({ label, url, summary }) =>
        `- [${label.replace(/[\\[\]]/g, "\\$&")}](${url})${summary ? `: ${summary}` : ""}`
      ).join("\n"),
    ].join("\n\n")),
    "## Site",
    `- [HTML profile](${person.url}agents/)\n- [JSON profile](${person.url}profile.json)\n- [Interactive town](${person.url})\n`,
  ].join("\n\n");

  const profileHTML = `
    <header>
      <h1>${escape(person.name)}</h1>
      <p>${escape(person.tagline)}</p>
    </header>
    ${sections.map(({ id, title, html, links }) => `
      <section id="${id}">
        <h2>${escape(title)}</h2>
        <div>
          ${html}
          <ul>
            ${links.map(({ label, url, path, date }) => `<li><a href="${escape(path ?? url)}">${escape(label)}</a>${date ? ` · <time>${date}</time>` : ""}</li>`).join("\n")}
          </ul>
        </div>
      </section>`).join("")}`;
  return { profile, structuredData, markdown, profileHTML };
}

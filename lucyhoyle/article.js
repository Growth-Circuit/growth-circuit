import { escape, scriptJSON } from "./escape.js";

export function articlePage({ link, html }, person) {
  const { label: title, url, date, category, summary } = link;
  const metadata = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: title, url, datePublished: date, articleSection: category, description: summary,
    author: { "@type": "Person", name: person.name, url: person.url },
  };
  const displayDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escape(title)} | ${escape(person.name)}</title>
    ${summary ? `<meta name="description" content="${escape(summary)}">` : ""}
    <link rel="canonical" href="${url}">
    <link rel="alternate" type="text/markdown" href="${url}index.md">
    <link rel="icon" href="/art/heart.webp">
    <script type="application/ld+json">${scriptJSON(metadata)}</script>
    <style>
      :root { color: #37271f; background: #fffbf3; font: 18px/1.7 system-ui, sans-serif }
      body { max-width: 39rem; margin: auto; padding: 0 5vw 4rem; overflow-wrap: anywhere }
      a { color: #923545; text-underline-offset: .18em }
      nav, header p { display: flex; flex-wrap: wrap; gap: 1rem; font-size: .85rem }
      nav { justify-content: space-between; padding: 1.5rem 0; font-weight: 650 }
      header { padding: 2rem 0 1rem; border-bottom: 1px solid #ddcdbf; margin-bottom: 2rem }
      header p { color: #805240 }
      h1,h2,h3 { font-family: Georgia, serif; line-height: 1.15; letter-spacing: -.025em }
      h1 { font-size: clamp(2rem, 6vw, 3.3rem); margin: .25em 0 }
      h2 { margin-top: 1.6em }
      blockquote { margin-inline: 0; padding-left: 1rem; border-left: 3px solid #db6377 }
      img { max-width: 100%; height: auto }
      pre, table { display: block; overflow-x: auto }
      pre { background: #f5ebdf; padding: 1em }
    </style>
  </head>
  <body>
    <nav><a href="/">← Town</a><a href="/agents/#writing">All writing</a><a href="./index.md">Markdown</a></nav>
    <main>
      <article>
        <header>
          ${category ? `<p>${escape(category)}</p>` : ""}
          <h1>${escape(title)}</h1>
          <p>${escape(person.name)} <time datetime="${date}">${displayDate}</time></p>
        </header>
        ${html}
      </article>
    </main>
  </body>
</html>`;
}

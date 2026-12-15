import { defineConfig } from "vite";
import { resolve, sep } from "node:path";
import { loadContent } from "./content.js";
import { blog } from "./content.config.js";
import { createProfile } from "./profile.js";
import { articlePage } from "./article.js";
import { escape, scriptJSON } from "./escape.js";

function publication(directory) {
  const content = loadContent(directory);
  const { person, rooms, posts } = content;
  const { markdown, profile, profileHTML, structuredData } = createProfile(content);
  const files = new Map([
    ["/llms.txt", { type: "text/plain", source: markdown }],
    ["/profile.json", { type: "application/json", source: JSON.stringify(profile, null, 2) + "\n" }],
  ]);
  for (const post of posts) {
    files.set(`${post.path}index.html`, { type: "text/html", source: articlePage(post, person) });
    files.set(`${post.path}index.md`, { type: "text/markdown", source: `# ${post.link.label}\n\n${post.body}\n` });
  }
  return { files, person, rooms, profileHTML, structuredData };
}

export function publishing(directory) {
  let current;
  function site() {
    return current ??= publication(directory);
  }
  return {
    name: "lucy-publishing",
    transformIndexHtml(html) {
      const { files, person, rooms, profileHTML, structuredData } = site();
      const isProfile = html.includes("<!-- profile -->");
      const fields = { bio: rooms.about.description, tagline: person.tagline };
      return {
        html: isProfile
          ? html.replace("<!-- profile -->", () => profileHTML)
          : html.replace(/\{\{(bio|tagline)\}\}/g, (_, key) => escape(fields[key])),
        tags: [
          ...["/llms.txt", "/profile.json"].map(href => ({
            tag: "link", attrs: { rel: "alternate", type: files.get(href).type, href },
          })),
          {
            tag: "script",
            injectTo: "head",
            attrs: { type: "application/ld+json" },
            children: scriptJSON(structuredData),
          },
          ...(isProfile ? [] : [{
            tag: "script",
            injectTo: "body",
            attrs: { type: "application/json", id: "town-content" },
            children: scriptJSON(Object.fromEntries(Object.entries(rooms).map(([id, { title, html, links }]) =>
              [id, { title, html, links }]
            ))),
          }]),
        ],
      };
    },
    generateBundle() {
      for (const [path, { source }] of site().files) {
        this.emitFile({ type: "asset", fileName: path.slice(1), source });
      }
    },
    // Serve the same generated documents in local development as on Pages.
    configureServer(server) {
      server.watcher.on("all", (_, path) => {
        if (path.startsWith(directory + sep) && path.endsWith(".md")) {
          current = undefined;
          server.ws.send({ type: "full-reload" });
        }
      });
      server.middlewares.use((req, res, next) => {
        const path = req.url.split("?")[0];
        if (!path.startsWith(blog.path) && path !== "/llms.txt" && path !== "/profile.json") return next();
        const file = site().files.get(path.endsWith("/") ? path + "index.html" : path);
        if (!file) return next();
        res.setHeader("Content-Type", `${file.type}; charset=utf-8`);
        res.end(file.source);
      });
    },
  };
}

export default defineConfig({
  build: { rolldownOptions: { input: ["index.html", "agents/index.html"] } },
  plugins: [publishing(resolve("content"))],
});

import { defineConfig } from "vite";
import { markdown, profile, profileHTML, structuredData } from "./profile.js";

const files = new Map([
  ["/llms.txt", { type: "text/plain", source: markdown }],
  ["/profile.json", { type: "application/json", source: JSON.stringify(profile, null, 2) + "\n" }],
]);

export default defineConfig({
  build: { rolldownOptions: { input: ["index.html", "agents/index.html"] } },
  plugins: [{
    name: "lucy-static-profile",
    transformIndexHtml(html) {
      return {
        html: html.replace("<!-- profile -->", () => profileHTML),
        tags: [
          ...Array.from(files, ([href, { type }]) => ({
            tag: "link", attrs: { rel: "alternate", type, href },
          })),
          {
            tag: "script",
            injectTo: "head",
            attrs: { type: "application/ld+json" },
            children: JSON.stringify(structuredData).replaceAll("<", "\\u003c"),
          },
        ],
      };
    },
    generateBundle() {
      for (const [path, { source }] of files) {
        this.emitFile({ type: "asset", fileName: path.slice(1), source });
      }
    },
    // Serve the same generated documents in local development as on Pages.
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const file = files.get(req.url.split("?")[0]);
        if (!file) return next();
        res.setHeader("Content-Type", `${file.type}; charset=utf-8`);
        res.end(file.source);
      });
    },
  }],
});

import { readdirSync, readFileSync } from "node:fs";
import { join, normalize, sep } from "node:path";
import { defineConfig, sessionDrivers } from "astro/config";
import cloudflare from "@astrojs/cloudflare";
import { unified } from "@astrojs/markdown-remark";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import { includeInSitemap } from "./src/lib/public-sitemap.mjs";

function imageSize(filePath) {
  const buf = readFileSync(filePath);
  // PNG (IHDR)
  if (buf.length >= 24 && buf.toString("ascii", 12, 16) === "IHDR") {
    return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  // WebP (RIFF....WEBP)
  if (buf.length >= 30 && buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    const chunk = buf.toString("ascii", 12, 16);
    if (chunk === "VP8X") {
      return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
    }
    if (chunk === "VP8 " && buf.length >= 30) {
      return { width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff };
    }
    if (chunk === "VP8L" && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
    }
  }
  // JPEG (SOF0/SOF2)
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) break;
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker === 0xc0 || marker === 0xc2) {
        return { width: buf.readUInt16BE(i + 7), height: buf.readUInt16BE(i + 5) };
      }
      if (len < 2) break;
      i += 2 + len;
    }
  }
  return null;
}

/** Local blog images fill the column without layout shift, and load lazily. */
function rehypeBlogImages() {
  const publicDir = join(process.cwd(), "public");
  return (tree) => {
    walk(tree);
  };

  function walk(node) {
    if (!node) return;
    if (node.type === "element" && node.tagName === "img") {
      const src = node.properties?.src;
      if (typeof src === "string" && src.startsWith("/blog/")) {
        const relative = decodeURIComponent(src).replace(/^\/+/, "");
        const filePath = normalize(join(publicDir, relative));
        if (filePath.startsWith(`${publicDir}${sep}`)) {
          try {
            const size = imageSize(filePath);
            if (size) {
              node.properties.width = size.width;
              node.properties.height = size.height;
            }
          } catch {
            // A missing file keeps the markdown image as authored.
          }
          if (!node.properties.loading) node.properties.loading = "lazy";
          if (!node.properties.decoding) node.properties.decoding = "async";
        }
      }
    }
    for (const child of node.children ?? []) walk(child);
  }
}

function rehypeKeepEndings() {
  return (tree) => {
    walk(tree);
  };

  function walk(node) {
    if (!node?.children) return;
    if (node.type === "element" && ["p", "li", "h2", "h3", "td"].includes(node.tagName)) protect(node);
    for (const child of node.children) walk(child);
  }

  function protect(node) {
    const texts = [];
    collect(node, texts);
    const words = texts.map((entry) => entry.node.value).join("").trim().split(/\s+/);
    if (words.length < 4) return;
    const last = texts.at(-1);
    const match = last?.node.value.match(/^(.*\S)(\s+)(\S+\s+\S+\s+\S+)\s*$/);
    if (!match) return;
    const { parent } = last;
    const index = parent.children.indexOf(last.node);
    if (index === -1) return;
    parent.children.splice(index, 1, { type: "text", value: match[1] }, {
      type: "element",
      tagName: "span",
      properties: { className: ["keep-together"] },
      children: [{ type: "text", value: `${match[2]}${match[3]}` }],
    });
  }

  function collect(node, texts) {
    for (const child of node.children ?? []) {
      if (child.type === "text") texts.push({ node: child, parent: node });
      else if (child.type === "element" && !["code", "pre"].includes(child.tagName)) collect(child, texts);
    }
  }
}

function rehypeWrapTables() {
  return (tree) => {
    wrap(tree);
  };

  function wrap(node) {
    if (!node?.children) return;
    node.children = node.children.flatMap((child) => {
      wrap(child);
      if (child.type === "element" && child.tagName === "table") {
        return [{
          type: "element",
          tagName: "div",
          properties: { className: ["blog-table-scroll"] },
          children: [child],
        }];
      }
      return [child];
    });
  }
}

export default defineConfig({
  site: "https://growthcircuit.club",
  output: "server",
  build: {
    concurrency: 4,
  },
  adapter: cloudflare({
    imageService: "passthrough",
    prerenderEnvironment: "node",
  }),
  markdown: {
    shikiConfig: { theme: "github-light" },
    processor: unified({
      smartypants: false,
      rehypePlugins: [rehypeKeepEndings, rehypeWrapTables, rehypeBlogImages],
    }),
  },
  integrations: [react(), sitemap({
    // /blog, /blog/<slug>, and /about stay in the sitemap. The RSS feed is not a page.
    filter: includeInSitemap,
    // Question pages render per request, so the sitemap can't find them on its own.
    customPages: readdirSync("./src/content/questions")
      .filter((name) => name.endsWith(".yaml"))
      .map((name) => `https://growthcircuit.club/q/${name.slice(0, -5)}`),
  })],
  redirects: {
    "/blog/grok-bot-front-door.png": {
      status: 301,
      destination: "/blog/how-we-run-growth-circuit-with-grok-bot/img/grok-bot-front-door.png",
    },
    "/blog/newsletter-weekly-draft.png": {
      status: 301,
      destination: "/blog/how-we-run-growth-circuit-with-grok-bot/img/newsletter-weekly-draft.png",
    },
  },
  session: {
    driver: sessionDrivers.memory(),
  },
});

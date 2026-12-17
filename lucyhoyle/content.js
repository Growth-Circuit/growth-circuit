import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import MarkdownIt from "markdown-it";
import { parse } from "yaml";
import { blog, siteURL, topics } from "./content.config.js";
import { aboutSchema, postSchema, roomSchema } from "./content.schema.js";

// Only the build runs this module. Never import raw Markdown into the client.
const markdown = new MarkdownIt({ html: false });

function readDocument(path, schema) {
  try {
    const source = readFileSync(path, "utf8").replaceAll("\r\n", "\n");
    const match = /^---\n([\s\S]*?)\n---(?:\n|$)/.exec(source);
    if (!match) throw new Error("Expected YAML front matter between --- lines");
    const meta = schema.parse(parse(match[1], { maxAliasCount: 0 }));
    const body = source.slice(match[0].length).trim();
    if (!body && !meta.draft) throw new Error("Missing Markdown body");
    return { meta, body };
  } catch (error) {
    throw new Error(`${path}: ${error.message}`, { cause: error });
  }
}

function readPosts(directory) {
  const posts = [];
  for (const name of readdirSync(directory).filter(blog.includes)) {
    const slug = name.slice(0, -3);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`${name}: use lowercase letters, numbers and single hyphens in the filename`);
    }
    const { meta, body } = readDocument(join(directory, name), postSchema);
    const { title, draft, ...details } = meta;
    if (draft) continue;
    const path = `${blog.path}${slug}/`;
    posts.push({
      path, body, html: markdown.render(body),
      link: { label: title, url: new URL(path, siteURL).href, path, ...details },
    });
  }
  return posts.sort((a, b) => b.link.date.localeCompare(a.link.date) || a.path.localeCompare(b.path));
}

export function loadContent(directory) {
  const posts = readPosts(join(directory, blog.directory));
  const rooms = {};
  let person;
  for (const [id, topic] of Object.entries(topics)) {
    const path = join(directory, `${topic}.md`);
    const { meta, body } = readDocument(path, id === "about" ? aboutSchema : roomSchema);
    const { title, links, ...facts } = meta;
    let description = body;
    if (id === "about") {
      const { role, company, ...other } = facts;
      person = { ...other, jobTitle: role, employer: company, url: siteURL };
      description = body.replace(/\{\{(\w+)\}\}/g, (_, key) => {
        if (!Object.hasOwn(facts, key)) throw new Error(`${path}: unknown profile field ${key}`);
        return facts[key];
      });
    }
    if (id === blog.room) links.unshift(...posts.map(post => post.link));
    rooms[id] = { title, description, html: markdown.render(description), links };
  }
  return { person, rooms, posts };
}

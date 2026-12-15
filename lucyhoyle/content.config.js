export const siteURL = "https://lucyhoyle.com/";

// Each topic is both a Markdown filename and a permanent /agents/ anchor.
export const topics = {
  about: "about",
  library: "writing",
  theatre: "speaking",
  cafe: "community",
  workshop: "projects",
};

export const blog = {
  directory: "blog",
  room: "library",
  path: "/blog/",
  includes: name => name.endsWith(".md") && !name.startsWith("_") && name !== "README.md",
};

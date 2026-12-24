/** Routes the public sitemap leaves out. /about stays in. */
const excludedPath = [
  /\/homepage-preview(?:\/|$)/,
  /\/auth(?:\/|$)/,
  /\/admin(?:\/|$)/,
  /\/newsletter\/confirm(?:\/|$)/,
  /\/community(?:\/|$)/,
  /\/people\/(?:claim|edit|admin)(?:\/|$)/,
  /\/(?:apply|myspace|submit|builds|questions|tags|challenges)(?:\/|$)/,
  /\/blog\/rss\.xml$/,
];

export function includeInSitemap(page) {
  const pathname = new URL(page).pathname;
  return !excludedPath.some((pattern) => pattern.test(pathname));
}

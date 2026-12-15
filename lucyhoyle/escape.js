// Plain metadata is text, not Markdown. Escape it in HTML and quoted attributes.
export function escape(value) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");
}

export function scriptJSON(value) {
  return JSON.stringify(value).replaceAll("<", "\\u003c");
}

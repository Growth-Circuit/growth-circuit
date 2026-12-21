// Runs inside the browser. Keep all measurements in CSS pixels.
export function measure() {
  const facts = [];
  const visible = (el) => {
    const b = el.getBoundingClientRect(),
      s = getComputedStyle(el);
    return (
      b.width &&
      b.height &&
      b.top < 5000 &&
      b.bottom > 0 &&
      s.visibility !== "hidden" &&
      s.opacity !== "0"
    );
  };
  const label = (el) => el.innerText.trim().replace(/\s+/g, " ").slice(0, 90);
  const add = (el, rule, detail) =>
    facts.push({
      rule,
      element: label(el),
      detail,
      y: Math.round(el.getBoundingClientRect().top),
    });
  for (const h of document.querySelectorAll("h1,h2")) {
    if (!visible(h)) continue;
    const walker = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    const lines = [];
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      for (const word of node.data.matchAll(/\S+/g)) {
        const r = document.createRange();
        r.setStart(node, word.index);
        r.setEnd(node, word.index + word[0].length);
        const box = r.getBoundingClientRect();
        if (!box.width || !box.height) continue;
        const mid = box.top + box.height / 2;
        let line = lines.find((l) => Math.abs(l.mid - mid) < box.height * 0.42);
        if (!line) {
          line = { mid, words: [] };
          lines.push(line);
        }
        line.words.push(word[0]);
      }
    }
    const last = lines.at(-1)?.words || [];
    if (
      lines.length > 1 &&
      last.length <= 2 &&
      lines.slice(0, -1).some((l) => l.words.length > last.length)
    )
      add(h, "wrap", "Short final line: " + last.join(" "));
  }
  for (const el of document.querySelectorAll(
    'button,a[class*="btn"],a[class*="button"],a[class*="cta"]',
  )) {
    if (!visible(el) || !label(el)) continue;
    const s = getComputedStyle(el);
    if (
      el.clientWidth &&
      (el.scrollWidth > el.clientWidth + 2 ||
        el.scrollHeight > el.clientHeight + 2)
    )
      add(el, "action", "Label overflows its control");
    const color = (v) =>
      /^rgb\((\d+), (\d+), (\d+)\)$/.exec(v)?.slice(1).map(Number);
    const fg = color(s.color),
      bg = color(s.backgroundColor);
    if (!fg || !bg || s.backgroundImage !== "none") continue;
    const light = (rgb) =>
      rgb.reduce(
        (sum, c, i) =>
          sum +
          [0.2126, 0.7152, 0.0722][i] *
            (c <= 10 ? c / 3294.6 : ((c / 255 + 0.055) / 1.055) ** 2.4),
        0.05,
      );
    const ratio = light(fg) / light(bg);
    if (Math.max(ratio, 1 / ratio) < 4.5)
      add(
        el,
        "action",
        "Check text contrast " + Math.max(ratio, 1 / ratio).toFixed(2) + ":1",
      );
  }
  const h = document.querySelector("h1");
  return {
    facts: facts.slice(0, 25),
    headline: h && visible(h) ? label(h) : "",
  };
}

export function changes(after, before) {
  const facts = after.facts.filter(
    (f) =>
      !before?.facts.some(
        (b) =>
          b.rule === f.rule && b.element === f.element && b.detail === f.detail,
      ),
  );
  if (before?.headline && before.headline !== after.headline)
    facts.push({
      rule: "preserve",
      element: before.headline,
      detail:
        "Confirm intended headline change to " +
        (after.headline || "[missing]"),
      y: 0,
    });
  return facts;
}

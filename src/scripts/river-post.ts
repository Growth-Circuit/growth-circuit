import { surveyCharts, surveyGroups, type SurveyChart, type SurveyGroup } from "@/data/ai-survey";
import { answerLabel } from "@/lib/survey-labels";

const svgNs = "http://www.w3.org/2000/svg";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.querySelector<HTMLElement>(".river-post")!;
const all = <T extends Element>(selector: string, parent: Element = root) => [...parent.querySelectorAll<T>(selector)];
/** Starts and stops with no speed or jolt. */
const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** Where a line of the river is at a height on the page, once it is drawn. Null on phones, where the charts sit too close to branch into. */
let river: { edge: number; x: (offset: number, y: number) => number } | null = null;
const joinRiver: Array<() => void> = [];

/** A slow fade in and out. Every part shares a start time, so the river and its branches glow together. */
function pulse(element: Element) {
  const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 3600, iterations: Infinity, direction: "alternate", easing: "cubic-bezier(.45,0,.55,1)" });
  animation.startTime = 0;
  return animation;
}

function setUpCopyButton() {
  const button = root.querySelector<HTMLButtonElement>(".copy")!;
  const label = button.textContent;
  button.addEventListener("click", async () => {
    try {
      const response = await fetch(button.dataset.markdown!);
      if (!response.ok) throw new Error(`${response.status}`);
      await navigator.clipboard.writeText(await response.text());
      button.textContent = "Copied as Markdown";
    } catch {
      button.textContent = "Couldn't copy";
    }
    setTimeout(() => (button.textContent = label), 2500);
  });
}

/** Each answer is a stream. Its width is the number of people, and it glides when the group changes. */
function setUpChart(figure: HTMLElement) {
  const id = figure.dataset.chart!;
  const chart: SurveyChart = surveyCharts[id];
  const svg = figure.querySelector("svg")!;
  const rows = all<HTMLElement>(".fan li", figure);
  const say = figure.querySelector(".say")!;
  const prompt = say.textContent;
  const most = rows.map((_, index) => Math.max(...Object.values(chart.answers).map((answers) => answers.counts[index])));
  let group: SurveyGroup = "all";
  let picked: number | null = null;
  let values = [...chart.answers.all!.counts];
  let frame = 0;
  let people = chart.answers.all!.people;
  let box = { width: 0, height: 0, left: 0, top: 0, rows: [] as Array<{ middle: number; height: number }> };

  svg.innerHTML = `<defs><linearGradient id="cool-${id}"><stop offset="0" stop-color="#9ccbda" stop-opacity=".55"/><stop offset="1" stop-color="#5aa5bd" stop-opacity=".9"/></linearGradient><linearGradient id="warm-${id}"><stop offset="0" stop-color="#bcd9dc" stop-opacity=".7"/><stop offset=".55" stop-color="#f8c57f"/><stop offset="1" stop-color="#f1a136"/></linearGradient><linearGradient id="branch-${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0"><stop offset=".15" stop-color="#6fb0c5" stop-opacity="0"/><stop offset=".62" stop-color="#7fbacc" stop-opacity=".6"/><stop offset="1" stop-color="#9ccbda" stop-opacity=".55"/></linearGradient><linearGradient id="branch-pulse-${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0"><stop offset=".2" stop-color="#6fb0c5" stop-opacity="0"/><stop offset=".65" stop-color="#6fb0c5" stop-opacity=".3"/><stop offset="1" stop-color="#9ccbda" stop-opacity="0"/></linearGradient></defs>`;
  const fades = all(`#branch-${id}, #branch-pulse-${id}`, svg);
  const addBranch = (width: number, opacity: number) => {
    const path = document.createElementNS(svgNs, "path");
    path.classList.add("branch");
    path.style.stroke = `url(#branch-${id})`;
    path.style.strokeWidth = String(width);
    path.style.strokeOpacity = String(opacity);
    svg.appendChild(path);
    return path;
  };
  const join = (window as any).__join ?? "a";
  root.dataset.join = join;
  const opening = addBranch(3, 1);
  opening.style.stroke = "#fff";
  const branchBand = addBranch(0, 0);
  const branchPulse = addBranch(0, 0);
  branchBand.style.fill = `url(#branch-${id})`;
  branchPulse.style.fill = `url(#branch-pulse-${id})`;
  if (!still) pulse(branchPulse);
  const strands = Array.from({ length: people }, () => addBranch(1.2, 1));
  const port = document.createElementNS(svgNs, "rect");
  port.classList.add("port");
  const addPath = (index: number, opacity: number) => {
    const path = document.createElementNS(svgNs, "path");
    path.style.fill = `url(#${chart.highlight.includes(index) ? "warm" : "cool"}-${id})`;
    path.style.setProperty("--o", String(opacity));
    path.dataset.answer = String(index);
    svg.appendChild(path);
    return path;
  };
  const glows = rows.map((_, index) => [0.13, 0.2].map((opacity) => addPath(index, opacity)));
  const threads = rows.map((_, index) => Array.from({ length: most[index] }, () => addPath(index, 1)));

  const measure = () => {
    const svgBox = svg.getBoundingClientRect();
    const origin = root.getBoundingClientRect();
    box = {
      width: svgBox.width,
      height: svgBox.height,
      left: svgBox.left - origin.left,
      top: svgBox.top - origin.top,
      rows: rows.map((row) => {
        const rowBox = row.getBoundingClientRect();
        return { middle: rowBox.top - svgBox.top + rowBox.height / 2, height: rowBox.height };
      }),
    };
  };
  const band = (startTop: number, startBottom: number, endTop: number, endBottom: number) => {
    const [near, far, right] = [box.width * 0.48, box.width * 0.52, box.width].map((x) => x.toFixed(2));
    const [a, b, c, d] = [startTop, startBottom, endTop, endBottom].map((y) => y.toFixed(2));
    return `M0 ${a}C${far} ${a} ${near} ${c} ${right} ${c}L${right} ${d}C${near} ${d} ${far} ${b} 0 ${b}Z`;
  };
  /** One strand per person leaves the right side of the river and runs into the chart. Outer strands land on top, so none cross. */
  const branch = (top: number, bottom: number, total: number) => {
    const from = -300;
    for (const fade of fades) {
      fade.setAttribute("y1", String(from));
      fade.setAttribute("y2", String(top));
    }
    const strand = (along: number) => {
      if (!river) return null;
      const offset = river.edge * (1 - 0.85 * along);
      const x = (y: number) => river!.x(offset, box.top + y) - box.left;
      const end = top + (bottom - top) * along;
      const [start, bend] = [x(from), x(from + 150)];
      return [`${start.toFixed(1)} ${from}`, `${bend.toFixed(1)} ${(from + (end - from) * 0.7).toFixed(1)}`, `${(bend * 0.6).toFixed(1)} ${end.toFixed(1)}`, `0 ${end.toFixed(1)}`];
    };
    const line = (points: string[] | null) => (points ? `M${points[0]}C${points.slice(1).join(" ")}` : "");
    strands.forEach((path, person) => {
      path.setAttribute("d", person < people ? line(strand((person + 0.5) / people)) : "");
      path.style.strokeOpacity = String(Math.min(1, Math.max(0, people - person)));
    });
    const [upper, lower] = [strand(0), strand(1)];
    const band = upper && lower ? `${line(upper)}L${lower[3]}C${lower[2]} ${lower[1]} ${lower[0]}Z` : "";
    branchBand.setAttribute("d", band);
    // People could pick several answers on one chart, so it has more lines inside than out. A fuller band evens out the color.
    branchBand.style.fillOpacity = String(0.28 + 0.45 * Math.max(0, 1 - people / total));
    branchPulse.setAttribute("d", band);
    opening.setAttribute("d", river && join !== "b" ? `M-.5 ${top - 1}V${bottom + 1}` : "");
    if (join === "b") {
      if (!port.isConnected) svg.appendChild(port);
      const box = river ? { x: -7, y: top - 9, width: 14, height: bottom - top + 18, rx: 7 } : { width: 0, height: 0 };
      for (const [name, value] of Object.entries(box)) port.setAttribute(name, String(value));
    }
  };
  const draw = () => {
    const total = values.reduce((sum, value) => sum + value, 0) || 1;
    const startGap = Math.min(2.6, (box.height * 0.6) / total);
    let y = (box.height - startGap * total) / 2;
    branch(y, y + startGap * total, total);
    values.forEach((value, index) => {
      const { middle, height } = box.rows[index];
      const endGap = Math.min(2.3, (height - 18) / Math.max(most[index], 1));
      const half = (endGap * value) / 2;
      const top = y;
      y += startGap * value;
      glows[index].forEach((path, layer) => {
        const spread = [8, 3.5][layer] * Math.min(1, value);
        path.setAttribute("d", value < 0.02 ? "" : band(top - spread * 0.4, y + spread * 0.4, middle - half - spread, middle + half + spread));
      });
      threads[index].forEach((path, person) => {
        const presence = Math.max(0, Math.min(1, value - person));
        const start = top + startGap * (person + 0.5);
        const end = middle - half + endGap * (person + 0.5);
        const thick = 0.62 * presence;
        path.setAttribute("d", presence ? band(start - thick, start + thick, end - thick, end + thick) : "");
      });
    });
  };
  const glide = () => {
    cancelAnimationFrame(frame);
    const from = [...values];
    const { counts: to, people: toPeople } = chart.answers[group]!;
    const fromPeople = people;
    if (still) {
      values = [...to];
      people = toPeople;
      draw();
      return;
    }
    let started = 0;
    const step = (now: number) => {
      started ||= now;
      const progress = Math.min(1, (now - started) / 850);
      values = from.map((value, index) => value + (to[index] - value) * ease(progress));
      people = fromPeople + (toPeople - fromPeople) * ease(progress);
      draw();
      if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };
  const write = () => {
    const { people, counts } = chart.answers[group]!;
    rows.forEach((row, index) => {
      const number = row.querySelector("b")!;
      number.textContent = answerLabel(chart, group, index);
      number.classList.toggle("small", number.textContent.includes("of"));
      row.querySelector("button")!.setAttribute("aria-pressed", String(picked === index));
    });
    svg.classList.toggle("picked", picked !== null);
    for (const path of all<SVGPathElement>("path[data-answer]", svg)) path.classList.toggle("on", Number(path.dataset.answer) === picked);
    if (picked === null) {
      say.textContent = prompt;
      return;
    }
    const who = group === "all" ? "people" : surveyGroups[group].name.toLowerCase();
    const { term, chat } = chart.answers;
    const compare = id !== "work" && group !== "term" && group !== "chat" && term && chat;
    say.textContent = `${counts[picked]} of ${people} ${who} gave this answer.${compare ? ` Terminal people: ${term.counts[picked]} of ${term.people}. Chat app people: ${chat.counts[picked]} of ${chat.people}.` : ""}`;
  };

  rows.forEach((row, index) =>
    row.querySelector("button")!.addEventListener("click", () => {
      picked = picked === index ? null : index;
      write();
    }),
  );
  const groupButtons = all<HTMLButtonElement>(".groups button", figure);
  for (const button of groupButtons) {
    button.addEventListener("click", () => {
      group = button.dataset.group as SurveyGroup;
      for (const other of groupButtons) other.setAttribute("aria-pressed", String(other === button));
      write();
      measure();
      glide();
    });
  }
  const redraw = () => {
    measure();
    draw();
  };
  new ResizeObserver(redraw).observe(svg);
  joinRiver.push(redraw);
  write();
}

function setUpQuotes() {
  const seen = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove("waiting");
        seen.unobserve(entry.target);
      }
    },
    { rootMargin: "0px 0px -22% 0px" },
  );
  for (const quote of all<HTMLElement>(".quote")) {
    if (!still) {
      quote.classList.add("waiting");
      seen.observe(quote);
    }
    const button = quote.querySelector<HTMLButtonElement>(".proof button")!;
    const dots = quote.querySelector<HTMLElement>(".dots")!;
    const inner = dots.firstElementChild as HTMLElement;
    const size = () => (dots.style.height = button.getAttribute("aria-expanded") === "true" ? `${inner.offsetHeight}px` : "0px");
    button.addEventListener("click", () => {
      button.setAttribute("aria-expanded", String(button.getAttribute("aria-expanded") !== "true"));
      size();
    });
    new ResizeObserver(size).observe(inner);
  }
}

/** Marks the section being read, and opens the list from the bar on small screens. */
function setUpGuide() {
  const guide = root.querySelector<HTMLElement>(".guide")!;
  const toggle = guide.querySelector<HTMLButtonElement>(".guide-toggle")!;
  const links = all<HTMLAnchorElement>("li a", guide);
  const headings = links.map((link) => document.getElementById(link.hash.slice(1))!);
  const open = (value: boolean) => toggle.setAttribute("aria-expanded", String(value));
  const mark = () => {
    const passed = headings.filter((heading) => heading.getBoundingClientRect().bottom < innerHeight * 0.4).length;
    const current = Math.max(0, passed - 1);
    links.forEach((link, index) => (index === current ? link.setAttribute("aria-current", "true") : link.removeAttribute("aria-current")));
    toggle.firstElementChild!.textContent = links[current].textContent;
  };
  // The tall top margin counts every heading already passed, so a jump down the page is noticed too.
  const crossing = new IntersectionObserver(mark, { rootMargin: "99999px 0px -60% 0px" });
  for (const heading of headings) crossing.observe(heading);
  mark();
  toggle.addEventListener("click", () => open(toggle.getAttribute("aria-expanded") !== "true"));
  guide.addEventListener("click", (event) => {
    if ((event.target as Element).closest("a")) open(false);
  });
  document.addEventListener("click", (event) => {
    if (!guide.contains(event.target as Node)) open(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || toggle.getAttribute("aria-expanded") !== "true") return;
    open(false);
    toggle.focus();
  });
}

/**
 * The river is drawn once into the page, so it scrolls with the text and nothing runs per frame.
 * The glow stays put and its edges brighten and dim. Two layers of thin lines drift a few pixels over it. Everything pauses when off screen.
 */
function setUpRiver() {
  const water = root.querySelector<HTMLElement>(".water")!;
  const step = 10;
  const tileHeight = 750;
  const lines = 40;
  const edge = (lines - 1) / 2;
  let drawn = "";
  let drifts: Animation[] = [];
  const drift = new WeakMap<Element, Animation>();
  const nearby = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const animation = drift.get(target);
        if (!animation) continue;
        if (isIntersecting) {
          animation.play();
          animation.startTime = 0;
        } else animation.pause();
      }
    },
    { rootMargin: "300px 0px" },
  );

  /** Where the middle of the river is at each step down the page, how far apart its lines are, and how wide it splits. */
  const course = () => {
    const origin = root.getBoundingClientRect();
    const place = (selector: string) => {
      const box = root.querySelector(selector)!.getBoundingClientRect();
      return { top: box.top - origin.top, bottom: box.bottom - origin.top, left: box.left - origin.left, width: box.width };
    };
    const width = origin.width;
    const height = Math.round(origin.height);
    const phone = width <= 900;
    const fork = place(".fork");
    const gutter = phone ? 20 : Math.max(110, place(".column").left * 0.47);
    const gap = phone ? 0.55 : 2.9;
    const middle = fork.left + fork.width * (phone ? 0.5 : 0.54);
    const opening = root.querySelector("#key-takeaways")!;
    const takeaways = place("#key-takeaways").top + parseFloat(getComputedStyle(opening).paddingTop);
    const advice = place("#what-to-do-if-you-run-a-marketing-team").top;
    const pool = place(".pool");
    // y, middle, gap between lines, split
    const points = [
      [0, middle + (phone ? 6 : 30), phone ? 1.8 : 3.4, 0],
      [phone ? fork.top + 20 : fork.top - 330, middle + (phone ? 6 : 20), phone ? 1.8 : 3.2, 0],
      [fork.bottom - (phone ? 84 : 120), middle, phone ? 2 : 2.9, fork.width * 0.3],
      [fork.bottom - 10, middle, phone ? 2 : 2.9, fork.width * 0.31],
      [takeaways - (phone ? 46 : 20), gutter, gap, 0],
    ];
    if (!phone) {
      all(".flow").forEach((figure, index) => {
        const box = figure.getBoundingClientRect();
        points.push([(box.top + box.bottom) / 2 - origin.top, gutter + (index % 2 ? 26 : -14), gap * (index % 2 ? 1.12 : 0.9), 0]);
      });
    }
    const inset = phone ? 170 : 200;
    points.push(
      [advice - 300, gutter, gap, 0],
      [advice + 160, gutter, gap * 0.85, phone ? 6 : 56],
      [pool.top - 330, gutter, gap * 0.85, phone ? 6 : 56],
      [pool.top - 10, gutter, gap, 0],
      [pool.top + inset, width / 2, width / lines, 0],
      [pool.bottom - inset, width / 2, width / lines, 0],
      [pool.bottom - (phone ? 6 : 0), gutter, gap, 0],
      [height + 400, gutter, gap, 0],
    );
    points.sort((a, b) => a[0] - b[0]);

    const count = Math.ceil((height + 400) / step) + 1;
    const tracks: number[][] = [[], [], []];
    let next = 1;
    for (let i = 0; i < count; i++) {
      const y = i * step;
      while (next < points.length - 1 && points[next][0] < y) next++;
      const [from, to] = [points[next - 1], points[next]];
      const progress = ease(Math.min(1, Math.max(0, (y - from[0]) / (to[0] - from[0] || 1))));
      tracks.forEach((track, k) => track.push(from[k + 1] + (to[k + 1] - from[k + 1]) * progress));
    }
    // Three passes of a moving average round off every bend.
    const reach = phone ? 3 : 5;
    const smooth = (track: number[]) => {
      let result = track;
      for (let pass = 0; pass < 3; pass++) {
        const input = result;
        const at = (i: number) => input[Math.max(0, Math.min(count - 1, i))];
        let sum = 0;
        for (let i = -reach; i <= reach; i++) sum += at(i);
        result = input.map((_, i) => {
          const mean = sum / (2 * reach + 1);
          sum += at(i + reach + 1) - at(i - reach);
          return mean;
        });
      }
      return result;
    };
    const [middles, gaps, splits] = tracks.map(smooth);
    const x = (offset: number, y: number) => {
      const i = Math.max(0, Math.min(count - 1, Math.round(y / step)));
      const wave = Math.min(phone ? 3 : 13, gaps[i] * (phone ? 2.2 : 4));
      return middles[i] + offset * gaps[i] + (offset < 0 ? -1 : 1) * splits[i] + Math.sin(y * 0.0031 + offset * 0.16) * wave * 0.6 + Math.sin(y * 0.0014 - offset * 0.09) * wave * 0.7;
    };
    return { width, height, phone, start: fork.top - (phone ? 4 : 430), forkTop: Math.round(fork.top), x };
  };

  const build = () => {
    const { width, height, phone, start, forkTop, x } = course();
    const key = [width, height, forkTop].join();
    if (key === drawn) return;
    drawn = key;
    nearby.disconnect();
    for (const animation of drifts) animation.cancel();
    drifts = [];
    water.textContent = "";

    // Lines run past each tile so the joins never show.
    const line = (offset: number, top: number, bottom: number) => {
      let px = x(offset, top - 150);
      let py = top - 150;
      let path = `M${px.toFixed(1)} -150`;
      for (let y = top - 120; y <= bottom + 150; y += 30) {
        const nx = x(offset, y);
        path += `Q${px.toFixed(1)} ${py - top} ${((px + nx) / 2).toFixed(1)} ${(py + y) / 2 - top}`;
        px = nx;
        py = y;
      }
      return path;
    };
    const side = (offset: number, top: number, bottom: number) => {
      const points: string[] = [];
      for (let y = top - 20; y <= bottom + 30; y += 10) points.push(`${x(offset, y).toFixed(1)} ${y - top}`);
      return points;
    };
    const glow = (top: number, bottom: number) =>
      [[-edge, -0.01], [0.01, edge]].map(([left, right]) => `<path d="M${side(left, top, bottom).join("L")}L${side(right, top, bottom).reverse().join("L")}Z" style="fill:rgba(150,205,222,.13)"/>`).join("") +
      [[-edge, "96,178,204,.05"], [edge, "246,186,104,.06"]]
        .map(([offset, color]) => [58, 42, 29, 18, 9].map((size) => `<path d="${line(Number(offset), top, bottom)}" stroke="rgba(${color})" stroke-width="${(size * (phone ? 0.34 : 1)).toFixed(1)}"/>`).join(""))
        .join("");
    const edges = (top: number, bottom: number) =>
      [[-edge, "72,166,196,.11"], [edge, "246,170,74,.11"]]
        .map(([offset, color]) => [44, 30, 18, 8].map((size) => `<path d="${line(Number(offset), top, bottom)}" stroke="rgba(${color})" stroke-width="${(size * (phone ? 0.34 : 1)).toFixed(1)}"/>`).join(""))
        .join("");
    const strands = (odd: number) => (top: number, bottom: number) => {
      let paths = "";
      for (let i = odd; i < lines; i += 2) {
        const offset = i - edge;
        const color = i % 10 === 7 ? "240,170,80,.65" : `86,160,184,${(0.62 * (1 - (0.45 * Math.abs(offset)) / edge)).toFixed(2)}`;
        paths += `<path d="${line(offset, top, bottom)}" stroke="rgba(${color})" stroke-width="${phone ? 0.8 : 1.15}"/>`;
      }
      return paths;
    };
    const scale = phone ? 0.3 : 1;
    const layers = [
      { draw: glow, sway: 0, seconds: 0, offset: 0 },
      ...(still ? [] : [{ draw: edges, sway: 0, seconds: 0, offset: 0, pulses: true }]),
      { draw: strands(0), sway: 4 * scale, seconds: 17, offset: 0 },
      { draw: strands(1), sway: -5 * scale, seconds: 22, offset: 0.35 },
    ];

    layers.forEach((layer, index) => {
      for (let top = 0; top < height; top += tileHeight) {
        const size = Math.min(tileHeight, height - top);
        let left = Infinity;
        let right = -Infinity;
        for (let y = top - 60; y <= top + size + 60; y += 20) {
          left = Math.min(left, x(-edge, y));
          right = Math.max(right, x(edge, y));
        }
        left = Math.floor(left - (phone ? 14 : 40));
        right = Math.ceil(right + (phone ? 14 : 40));
        const tile = document.createElementNS(svgNs, "svg");
        tile.setAttribute("width", String(right - left));
        tile.setAttribute("height", String(size));
        tile.setAttribute("viewBox", `${left} 0 ${right - left} ${size}`);
        tile.style.top = `${top}px`;
        tile.style.left = `${left}px`;
        const name = `river-fade-${index}-${top}`;
        const fades = top < start + 400;
        tile.innerHTML = fades
          ? `<defs><linearGradient id="${name}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${start - top}" y2="${start - top + (phone ? 90 : 300)}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${name}-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${size}"><rect width="${width}" height="${size}" fill="url(#${name})"/></mask></defs><g mask="url(#${name}-mask)">${layer.draw(top, top + size)}</g>`
          : layer.draw(top, top + size);
        water.appendChild(tile);
        if (still || !(layer.sway || "pulses" in layer)) continue;
        const animation = "pulses" in layer ? pulse(tile) : tile.animate([{ transform: `translateX(${-layer.sway}px)` }, { transform: `translateX(${layer.sway}px)` }], {
          duration: layer.seconds * 1000,
          iterations: Infinity,
          direction: "alternate",
          easing: "cubic-bezier(.45,0,.55,1)",
          delay: -layer.offset * layer.seconds * 1000,
        });
        animation.startTime = 0;
        drifts.push(animation);
        drift.set(tile, animation);
        nearby.observe(tile);
      }
    });
    river = phone ? null : { edge, x };
    for (const join of joinRiver) join();
    requestAnimationFrame(() => water.classList.add("in"));
  };

  let wait: ReturnType<typeof setTimeout>;
  document.fonts.ready.then(() => {
    build();
    new ResizeObserver(() => {
      clearTimeout(wait);
      wait = setTimeout(build, 160);
    }).observe(root);
  });
}

setUpCopyButton();
all<HTMLElement>(".flow").forEach(setUpChart);
setUpQuotes();
setUpGuide();
setUpRiver();

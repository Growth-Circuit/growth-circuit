import { surveyCharts, surveyGroups, type SurveyChart, type SurveyGroup } from "@/data/ai-survey";
import { answerLabel } from "@/lib/survey-labels";

const svgNs = "http://www.w3.org/2000/svg";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const root = document.querySelector<HTMLElement>(".river-post")!;
const all = <T extends Element>(selector: string, parent: Element = root) => [...parent.querySelectorAll<T>(selector)];
/** Starts and stops with no speed or jolt. */
const ease = (t: number) => t * t * t * (t * (6 * t - 15) + 10);

/** How tall the bundle of strands is where it enters a chart. The river and the chart both use it, so they line up. */
const bundleHeight = (id: string, height: number) => Math.min(2.6 * surveyCharts[id].answers.all!.people, height * 0.6);

/** A slow fade in and out. Every part shares a start time, so the whole river glows together. */
function pulse(element: Element) {
  const animation = element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 3600, iterations: Infinity, direction: "alternate", easing: "cubic-bezier(.45,0,.55,1)" });
  animation.startTime = 0;
  return animation;
}

function setUpCopyButton() {
  const button = root.querySelector<HTMLButtonElement>(".copy")!;
  const text = button.querySelector("span")!;
  const label = text.textContent;
  button.addEventListener("click", async () => {
    try {
      const response = await fetch(button.dataset.markdown!);
      if (!response.ok) throw new Error(`${response.status}`);
      await navigator.clipboard.writeText(await response.text());
      text.textContent = "Copied as Markdown";
    } catch {
      text.textContent = "Couldn't copy";
    }
    setTimeout(() => (text.textContent = label), 2500);
  });
}

/** Each answer is a stream. Its width is the number of people, and it glides when the group changes. */
function setUpChart(figure: HTMLElement) {
  const id = figure.dataset.chart!;
  const chart: SurveyChart = surveyCharts[id];
  const svg = figure.querySelector("svg")!;
  const rows = all<HTMLElement>(".fan li", figure);
  const say = figure.querySelector(".say")!;
  const most = rows.map((_, index) => Math.max(...Object.values(chart.answers).map((answers) => answers.counts[index])));
  let group: SurveyGroup = "all";
  let picked: number | null = null;
  let values = [...chart.answers.all!.counts];
  let frame = 0;
  let box = { width: 0, height: 0, rows: [] as Array<{ middle: number; height: number }> };

  svg.innerHTML = `<defs><linearGradient id="cool-${id}"><stop offset="0" stop-color="#9ccbda" stop-opacity=".55"/><stop offset="1" stop-color="#5aa5bd" stop-opacity=".9"/></linearGradient><linearGradient id="warm-${id}"><stop offset="0" stop-color="#bcd9dc" stop-opacity=".7"/><stop offset=".55" stop-color="#f8c57f"/><stop offset="1" stop-color="#f1a136"/></linearGradient></defs>`;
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
    box = {
      width: svgBox.width,
      height: svgBox.height,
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
  const draw = () => {
    const total = values.reduce((sum, value) => sum + value, 0) || 1;
    const startGap = bundleHeight(id, box.height) / total;
    let y = (box.height - startGap * total) / 2;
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
    const to = chart.answers[group]!.counts;
    if (still) {
      values = [...to];
      draw();
      return;
    }
    let started = 0;
    const step = (now: number) => {
      started ||= now;
      const progress = Math.min(1, (now - started) / 850);
      values = from.map((value, index) => value + (to[index] - value) * ease(progress));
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
      say.textContent = "";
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
 * With a mouse, a soft light drifts along the strands after the pointer. Only that patch is redrawn, and only until it settles.
 * On wide screens the river runs through each chart: the strand of everyone who answered leaves, plugs in, and comes back out below.
 */
function setUpRiver() {
  const water = root.querySelector<HTMLElement>(".water")!;
  const step = 10;
  const tileHeight = 750;
  const lines = 40;
  const edge = (lines - 1) / 2;
  let drawn = "";
  let drifts: Animation[] = [];
  let sways: Animation[] = [];
  let mouth = 0;
  let draw: ((offset: number, top: number, bottom: number) => string) | null = null;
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

  /** The slow side to side drift of a layer of strands. */
  const swaying = ({ sway, seconds, offset }: { sway: number; seconds: number; offset: number }): [Keyframe[], KeyframeAnimationOptions] => [
    [{ transform: `translateX(${-sway}px)` }, { transform: `translateX(${sway}px)` }],
    { duration: seconds * 1000, iterations: Infinity, direction: "alternate", easing: "cubic-bezier(.45,0,.55,1)", delay: -offset * seconds * 1000 },
  ];

  // The light that drifts after the mouse: a wide bloom that thins out as it spreads, a soft halo along the strands, and brighter copies of the strands.
  const patch = 600;
  const bloom = document.createElement("div");
  bloom.className = "bloom";
  const light = document.createElementNS(svgNs, "svg");
  light.setAttribute("class", "light");
  light.setAttribute("width", String(patch));
  light.setAttribute("height", String(patch));
  light.innerHTML = `<defs><clipPath id="river-mouth"><rect width="${patch}" height="${patch}"/></clipPath></defs><g clip-path="url(#river-mouth)"><g class="halo"></g><g></g><g></g></g><g visibility="hidden"></g>`;
  const [, strandsGroup, feelers] = [...light.children] as SVGElement[];
  const [halo, ...lit] = [...strandsGroup.children] as SVGGElement[];
  const mouthRect = light.querySelector("clipPath rect")!;
  /** Blue on the left bank, yellow in the middle, orange on the right. */
  const tint = (offset: number) => {
    const at = Math.max(0, Math.min(1, (offset + edge) / (2 * edge))) * 2;
    const [from, to] = at < 1 ? [[52, 168, 214], [255, 206, 84]] : [[255, 206, 84], [247, 146, 56]];
    return `rgb(${from.map((value, i) => Math.round(value + (to[i] - value) * (at < 1 ? at : at - 1))).join()})`;
  };
  const strand = (parent: SVGElement, offset: number, width: number) => {
    const path = document.createElementNS(svgNs, "path");
    path.setAttribute("stroke", tint(offset));
    path.setAttribute("stroke-width", String(width));
    parent.appendChild(path);
    return { offset, path };
  };
  const offsets = Array.from({ length: lines }, (_, i) => i - edge);
  const thin = offsets.map((offset, i) => strand(lit[i % 2], offset, 1.8));
  const wide = offsets.filter((_, i) => i % 4 === 1).map((offset) => strand(halo, offset, 34));
  // Never seen. They tell whether the mouse is on the river, and on which strands.
  const feel = offsets.filter((_, i) => i % 2).map((offset) => strand(feelers, offset, 22));
  let mouse: { x: number; y: number } | null = null;
  const spot = { x: 0, y: 0, offset: 0 };
  const goal = { x: 0, y: 0, offset: 0 };
  // The brightness follows a second value that follows the mouse, so it starts and ends without a jolt.
  let rising = 0;
  let glow = 0;
  let frame = 0;
  let last = 0;

  /** The average strand under the mouse, or null when it is off the river. */
  const underMouse = (x: number, y: number) => {
    const point = new DOMPoint(x, 20);
    const touched = feel.filter(({ offset, path }) => {
      path.setAttribute("d", draw!(offset, y - 20, y + 20));
      return path.isPointInStroke(point);
    });
    return touched.length ? touched.reduce((sum, { offset }) => sum + offset, 0) / touched.length : null;
  };

  const shine = (now: number) => {
    frame = 0;
    if (!draw) return;
    const passed = Math.min(50, now - last);
    last = now;
    const toward = (time: number) => 1 - Math.exp(-passed / time);
    const origin = root.getBoundingClientRect();
    const at = mouse && { x: mouse.x - origin.left, y: mouse.y - origin.top };
    const under = at && underMouse(at.x, at.y);
    let target = 0;
    if (at && under !== null) {
      Object.assign(goal, at, { offset: under });
      if (glow < 0.02) Object.assign(spot, goal);
      // Too far to drift there: fade out here first, then come up at the new place.
      target = Math.hypot(goal.x - spot.x, goal.y - spot.y) < 340 ? 1 : 0;
    }
    const pace = target ? 420 : under === null ? 620 : 260;
    rising += (target - rising) * toward(pace);
    glow += (rising - glow) * toward(pace);
    if (target) {
      const drift = still ? 1 : toward(320);
      spot.x += (goal.x - spot.x) * drift;
      spot.y += (goal.y - spot.y) * drift;
      spot.offset += (goal.offset - spot.offset) * toward(480);
    }
    if (!target && glow < 0.004) {
      rising = glow = 0;
      light.style.opacity = bloom.style.opacity = "0";
      if (under === null) return;
    }

    // Whole pixels, or the edge of the patch shows as a hairline.
    const left = Math.round(spot.x - patch / 2);
    const top = Math.round(spot.y - patch / 2);
    light.setAttribute("viewBox", `${left} 0 ${patch} ${patch}`);
    light.style.transform = `translate(${left}px, ${top}px)`;
    light.style.opacity = bloom.style.opacity = glow.toFixed(3);
    bloom.style.transform = `translate(${spot.x.toFixed(1)}px, ${spot.y.toFixed(1)}px)`;
    bloom.style.backgroundColor = tint(spot.offset);
    mouthRect.setAttribute("x", String(left));
    mouthRect.setAttribute("y", String(Math.max(0, Math.round(mouth - top))));
    const near = (offset: number) => Math.exp(-(((offset - spot.offset) / 13) ** 2));
    for (const { offset, path } of wide) {
      path.setAttribute("d", draw(offset, top, top + patch));
      path.setAttribute("opacity", (0.05 + 0.3 * near(offset)).toFixed(3));
    }
    for (const { offset, path } of thin) {
      path.setAttribute("d", draw(offset, top, top + patch));
      path.setAttribute("opacity", (0.12 + 0.63 * near(offset)).toFixed(3));
    }
    const settled = target === 1 && glow > 0.995 && Math.hypot(goal.x - spot.x, goal.y - spot.y) < 0.5 && Math.abs(goal.offset - spot.offset) < 0.1;
    if (!settled) frame = requestAnimationFrame(shine);
  };
  const wake = () => {
    if (!draw || frame) return;
    last = performance.now();
    frame = requestAnimationFrame(shine);
  };
  addEventListener("pointermove", (event) => {
    mouse = event.pointerType === "mouse" ? { x: event.clientX, y: event.clientY } : null;
    wake();
  }, { passive: true });
  addEventListener("scroll", () => mouse && wake(), { passive: true });
  document.documentElement.addEventListener("pointerleave", () => {
    mouse = null;
    wake();
  });

  type Detour = { people: number; height: number; card: number; from: number; into: number; out: number; to: number };

  /** Where strands leave the river, enter each chart, come out again and rejoin. */
  const detours = (): Detour[] => {
    const origin = root.getBoundingClientRect();
    const found = all<HTMLElement>(".flow").map((figure) => {
      const id = figure.dataset.chart!;
      const card = figure.getBoundingClientRect();
      const fan = figure.querySelector("svg")!.getBoundingClientRect();
      const height = bundleHeight(id, fan.height);
      const into = Math.round(fan.top + fan.height / 2 - origin.top);
      // Measured from the link to the table, so opening the table never moves the strands coming out.
      const out = Math.round(figure.querySelector("summary")!.getBoundingClientRect().bottom - origin.top - height / 2 - 16);
      return { people: surveyCharts[id].answers.all!.people, height, card: card.left - origin.left, from: into - 300, into, out, to: out + 300 };
    });
    // Two charts close together share the space between them.
    for (let i = 1; i < found.length; i++) {
      if (found[i - 1].to + 20 > found[i].from) {
        const middle = Math.round((found[i - 1].out + found[i].into) / 2);
        found[i - 1].to = Math.min(found[i - 1].to, middle - 10);
        found[i].from = Math.max(found[i].from, middle + 10);
      }
    }
    return found;
  };

  /** The connectors where the strands enter and leave a card. */
  const addPorts = (stops: Detour[]) => {
    for (const port of all(".port")) port.remove();
    const origin = root.getBoundingClientRect().top;
    const figures = all<HTMLElement>(".flow");
    const tops = figures.map((figure) => figure.getBoundingClientRect().top - origin);
    stops.forEach(({ height, into, out }, index) => {
      for (const middle of [into, out]) {
        const port = document.createElement("span");
        port.className = "port";
        port.style.top = `${middle - tops[index] - height / 2 - 9}px`;
        port.style.height = `${height + 18}px`;
        figures[index].appendChild(port);
      }
    });
  };

  /** The header's Subscribe button, when there is clear space beside the title for the river to pour out of it. */
  const subscribeButton = (origin: DOMRect) => {
    const button = document.querySelector(".gc-subscribe")?.getBoundingClientRect();
    if (!button?.width || button.bottom > origin.top) return null;
    const title = document.createRange();
    title.selectNodeContents(root.querySelector("h1")!);
    const x = button.left + button.width / 2 - origin.left;
    return title.getBoundingClientRect().right - origin.left < x - 70 ? { x, y: Math.round(button.top + button.height / 2 - origin.top) } : null;
  };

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
    const [builders, tastemakers] = [place(".fork span"), place(".fork span + span")].map((label) => label.left + label.width / 2);
    // On phones each stream runs through the middle of its label.
    const middle = phone ? (builders + tastemakers) / 2 : fork.left + fork.width * 0.54;
    const split = phone ? (tastemakers - builders) / 2 - 8 : fork.width * 0.31;
    const opening = root.querySelector("#key-takeaways")!;
    const takeaways = place("#key-takeaways").top + parseFloat(getComputedStyle(opening).paddingTop);
    const advice = place("#what-to-do-if-you-run-a-marketing-team").top;
    const pool = place(".pool");
    const source = phone ? null : subscribeButton(origin);
    // y, middle, gap between lines, split
    const points = [
      ...(source
        ? [[source.y, source.x, 2.2, 0], [source.y + 90, source.x, 2.2, 0], [fork.top + 10, source.x, 2.8, 0]]
        : [[0, middle + (phone ? 6 : 30), phone ? 1.8 : 3.4, 0], [fork.top + (phone ? 20 : 40), middle + (phone ? 6 : 20), phone ? 1.8 : 3.2, 0]]),
      [fork.bottom - (phone ? 84 : 120), middle, phone ? 2 : 2.9, phone ? split : fork.width * 0.3],
      [fork.bottom + (phone ? -10 : 24), middle, phone ? 2 : 2.9, split],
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
    return { width, height, phone, start: fork.top - (phone ? 4 : 0), forkTop: Math.round(fork.top), source: source?.y, x };
  };

  const build = () => {
    const { width, height, phone, start, forkTop, source, x } = course();
    const key = [width, height, forkTop, source].join();
    if (key === drawn) return;
    drawn = key;
    nearby.disconnect();
    for (const animation of drifts) animation.cancel();
    drifts = [];
    draw = null;
    water.textContent = "";
    const stops = phone ? [] : detours();
    addPorts(stops);

    /** The curves a strand takes into a chart and back. The outermost strand enters at the top and leaves at the bottom, so none cross. */
    const curves = (stop: Detour, offset: number, top: number) => {
      const along = (edge - offset + 0.5) / stop.people - 0.5;
      const inside = stop.card + 14;
      const at = (y: number, x: number) => `${x.toFixed(1)} ${(y - top).toFixed(1)}`;
      const lean = (y: number) => (x(offset, y + 10) - x(offset, y - 10)) / 20;
      const [start, end] = [x(offset, stop.from), x(offset, stop.to)];
      const [enter, leave] = [stop.into + along * stop.height, stop.out - along * stop.height];
      const [down, up] = [(enter - stop.from) * 0.72, (stop.to - leave) * 0.72];
      const reach = (from: number) => stop.card - (stop.card - from) * 0.55;
      return {
        start: at(stop.from, start),
        into: `C${at(stop.from + down, start + lean(stop.from) * down)} ${at(enter, reach(start))} ${at(enter, stop.card)}H${inside.toFixed(1)}`,
        intoBack: `H${stop.card.toFixed(1)}C${at(enter, reach(start))} ${at(stop.from + down, start + lean(stop.from) * down)} ${at(stop.from, start)}`,
        inside: at(enter, inside),
        outside: at(leave, inside),
        out: `H${stop.card.toFixed(1)}C${at(leave, reach(end))} ${at(stop.to - up, end - lean(stop.to) * up)} ${at(stop.to, end)}`,
        outBack: `C${at(stop.to - up, end - lean(stop.to) * up)} ${at(leave, reach(end))} ${at(leave, stop.card)}H${inside.toFixed(1)}`,
        end: at(stop.to, end),
      };
    };
    const leaves = (stop: Detour, offset: number) => edge - offset < stop.people - 0.5;
    /** The stretches a strand spends in the river between two heights, and the charts it visits on the way. */
    const route = (offset: number, top: number, bottom: number) => {
      const visits = stops.filter((stop) => stop.to > top && stop.from < bottom && leaves(stop, offset));
      const ends = [top, ...visits.flatMap((stop) => [stop.from, stop.to]), bottom];
      return { visits, runs: Array.from({ length: visits.length + 1 }, (_, i) => [ends[2 * i], ends[2 * i + 1]]) };
    };
    // Lines run past each tile so the joins never show.
    const line = (offset: number, top: number, bottom: number) => {
      const { visits, runs } = route(offset, top - 150, bottom + 150);
      let path = "";
      runs.forEach(([from, to], index) => {
        if (from < to) {
          let px = x(offset, from);
          let py = from;
          if (!path) path = `M${px.toFixed(1)} ${from - top}`;
          for (let y = (Math.floor(from / 30) + 1) * 30; y < to; y += 30) {
            const nx = x(offset, y);
            path += `Q${px.toFixed(1)} ${py - top} ${((px + nx) / 2).toFixed(1)} ${(py + y) / 2 - top}`;
            px = nx;
            py = y;
          }
          path += `Q${px.toFixed(1)} ${py - top} ${x(offset, to).toFixed(1)} ${to - top}`;
        }
        const stop = visits[index];
        if (!stop) return;
        const { start, into, outside, out } = curves(stop, offset, top);
        path += `${path ? "" : `M${start}`}${into}M${outside}${out}`;
      });
      return path;
    };
    /** The pale fill between two strands. It follows them into the charts. */
    const fill = (left: number, right: number, top: number, bottom: number) => {
      const side = (offset: number, from: number, to: number) => {
        const points = [`${x(offset, from).toFixed(1)} ${from - top}`];
        for (let y = (Math.floor(from / 10) + 1) * 10; y < to; y += 10) points.push(`${x(offset, y).toFixed(1)} ${y - top}`);
        return [...points, `${x(offset, to).toFixed(1)} ${to - top}`];
      };
      let path = "";
      const add = (from: number, to: number, a: number, b: number) => {
        if (from < to && a < b) path += `M${side(a, from, to).join("L")}L${side(b, from, to).reverse().join("L")}Z`;
      };
      let y = top - 20;
      for (const stop of stops.filter((stop) => stop.to > top - 20 && stop.from < bottom + 20)) {
        add(y, stop.from, left, right);
        const border = edge - stop.people + 0.5;
        add(Math.max(y, stop.from), Math.min(stop.to, bottom + 20), left, Math.min(right, border));
        const first = Math.max(left, border);
        if (first < right) {
          const [a, b] = [curves(stop, first, top), curves(stop, right, top)];
          path += `M${b.start}${b.into}L${a.inside}${a.intoBack}ZM${b.outside}${b.out}L${a.end}${a.outBack}Z`;
        }
        y = stop.to;
      }
      add(y, bottom + 20, left, right);
      return path;
    };
    const glow = (top: number, bottom: number) =>
      [[-edge, -0.01], [0.01, edge]].map(([left, right]) => `<path d="${fill(left, right, top, bottom)}" style="fill:rgba(150,205,222,.13)"/>`).join("") +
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
      for (let top = source ?? 0, size; top < height; top += size) {
        size = Math.min(top < 0 ? -top : tileHeight, height - top);
        let left = Infinity;
        let right = -Infinity;
        for (let y = top - 60; y <= top + size + 60; y += 20) {
          left = Math.min(left, x(-edge, y));
          right = Math.max(right, x(edge, y));
        }
        for (const stop of stops) if (stop.to > top && stop.from < top + size) right = Math.max(right, stop.card);
        left = Math.floor(left - (phone ? 14 : 40));
        right = Math.ceil(right + (phone ? 14 : 40));
        const tile = document.createElementNS(svgNs, "svg");
        tile.setAttribute("width", String(right - left));
        tile.setAttribute("height", String(size));
        tile.setAttribute("viewBox", `${left} 0 ${right - left} ${size}`);
        tile.style.top = `${top}px`;
        tile.style.left = `${left}px`;
        const name = `river-fade-${index}-${top}`;
        const fades = source === undefined && top < start + 400;
        tile.innerHTML = fades
          ? `<defs><linearGradient id="${name}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${start - top}" y2="${start - top + (phone ? 90 : 170)}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="${name}-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="${width}" height="${size}"><rect width="${width}" height="${size}" fill="url(#${name})"/></mask></defs><g mask="url(#${name}-mask)">${layer.draw(top, top + size)}</g>`
          : layer.draw(top, top + size);
        water.appendChild(tile);
        if (still || !(layer.sway || "pulses" in layer)) continue;
        const animation = "pulses" in layer ? pulse(tile) : tile.animate(...swaying(layer));
        animation.startTime = 0;
        drifts.push(animation);
        drift.set(tile, animation);
        nearby.observe(tile);
      }
    });
    if (!phone) {
      draw = line;
      mouth = source ?? start + 60;
      water.appendChild(bloom);
      water.appendChild(light);
      for (const animation of sways) animation.cancel();
      sways = still ? [] : layers.filter((layer) => layer.sway).map((layer, odd) => {
        const animation = lit[odd].animate(...swaying(layer));
        animation.startTime = 0;
        return animation;
      });
      if (mouse) wake();
    }
    requestAnimationFrame(() => water.classList.add("in"));
  };

  let wait: ReturnType<typeof setTimeout>;
  let width = root.offsetWidth;
  document.fonts.ready.then(() => {
    build();
    new ResizeObserver(() => {
      clearTimeout(wait);
      // Opening a table or a stat only changes the height, so redraw before the next frame. A window being dragged can wait.
      if (root.offsetWidth === width) return build();
      width = root.offsetWidth;
      wait = setTimeout(build, 160);
    }).observe(root);
  });
}

setUpCopyButton();
all<HTMLElement>(".flow").forEach(setUpChart);
setUpQuotes();
setUpGuide();
setUpRiver();

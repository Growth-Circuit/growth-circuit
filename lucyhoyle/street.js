import { icon } from "./icons.js";

// Positions are percentages of each street scene: [door x, pavement y, sign x, sign y].
const landscape = {
  library: [9, 80, 11, 42],
  theatre: [29, 74, 29, 50],
  about: [50.4, 65, 50.4, 41],
  workshop: [71, 78, 70, 50],
  cafe: [87, 83, 88, 42],
};
const portrait = {
  library: [7, 70, 18, 48],
  theatre: [28, 68, 21, 59],
  about: [51.2, 64, 50, 37],
  workshop: [73, 71, 79, 59],
  cafe: [91, 76, 83, 48],
};

export function street(visit, start) {
  const tall = matchMedia("(max-aspect-ratio: 9/10)");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const main = document.querySelector("main");
  const visitor = document.querySelector(".visitor");
  const doors = document.querySelector("#doors");
  const walk = document.querySelector("#walk");
  let entering, stop, arrival;

  function place() {
    const plan = tall.matches ? portrait : landscape;
    for (const [id, [x,y,sx,sy]] of Object.entries(plan)) {
      const door = document.getElementById(id);
      door.style.cssText = `left:${x}%;top:${y}%;--dx:${sx-x}vw;--dy:${sy-y}dvh`;
    }
  }

  function progress() {
    return Math.max(0, Math.min(1, scrollY / (document.documentElement.scrollHeight - innerHeight)));
  }

  function draw() {
    const p = progress();
    const zoom = 1 + p * (tall.matches ? .77 : .83);
    main.style.setProperty("--zoom", zoom);
    main.style.setProperty("--fade", Math.max(0, 1 - p*4));
    main.style.setProperty("--depth", `${p*10}px`);
    // Keep signs inside the viewport until their storefronts pass the camera.
    for (const door of doors.children) {
      const [x, , sx] = (tall.matches ? portrait : landscape)[door.id];
      const center = 51.5 + (sx - 51.5) * zoom;
      const entrance = 51.5 + (x - 51.5) * zoom;
      const edge = door.offsetWidth / innerWidth * 50 * zoom;
      const past = entrance < -edge || entrance > 100 + edge;
      door.inert = past;
      door.classList.toggle("passed", past);
      const inset = door.lastElementChild.offsetWidth / innerWidth * 50 + 2;
      const position = Math.max(inset, Math.min(center, 100-inset));
      door.style.setProperty("--shift", `${(position-center)/zoom}vw`);
    }
    walk.classList.toggle("return", p > .96);
    if (!entering) {
      visitor.style.left = `${50+p}%`;
      visitor.style.top = `${85-p*10}%`;
      visitor.style.setProperty("--size", 1-p*.5);
    }
  }

  function steps() {
    clearTimeout(stop);
    visitor.classList.add("walking");
    stop = setTimeout(() => visitor.classList.remove("walking"), 200);
  }

  function reset() {
    clearTimeout(arrival);
    entering = null;
    main.inert = false;
    main.classList.remove("entering");
    doors.querySelector(".destination")?.classList.remove("destination");
    visitor.classList.remove("walking");
    draw();
  }

  function enter(id) {
    if (entering) return;
    start();
    const door = document.getElementById(id);
    // Map shortcuts can target a doorway already outside the zoomed viewport.
    const target = door.querySelector(".target");
    let rect = target.getBoundingClientRect();
    if (rect.right < 0 || rect.left > innerWidth) {
      window.scrollTo(0, 0);
      draw();
      rect = target.getBoundingClientRect();
    }
    entering = id;
    clearTimeout(stop);
    // Stop on the pavement in front of the shop, keeping the destination sign
    // and feet in view even when the doorway is partly beyond the camera.
    const x = Math.max(9, Math.min(91, (rect.left + rect.width / 2) / innerWidth * 100));
    const y = Math.min(89, rect.bottom / innerHeight * 100);
    main.inert = true;
    door.classList.add("destination");
    main.classList.add("entering");
    visitor.classList.add("walking");
    visitor.style.left = `${x}%`;
    visitor.style.top = `${y}%`;
    visitor.style.setProperty("--size", id === "about" ? .38 : Math.min(1, .68 + (y - 70) * .02));
    arrival = setTimeout(() => {
      visitor.classList.remove("walking");
      visit(id);
    }, reduced.matches ? 0 : 1050);
  }

  for (const id of Object.keys(landscape)) {
    const door = document.createElement("button");
    door.id = id;
    door.className = "door";
    door.innerHTML = `<span class="target"></span>
      <span class="sign">${icon(id)}<span data-text="${id}"></span></span>`;
    door.onclick = () => enter(id);
    doors.append(door);
  }
  place();
  draw();
  window.addEventListener("resize", () => { place(); draw(); });
  window.addEventListener("scroll", () => {
    if (scrollY > 5) start();
    if (!entering) steps();
    draw();
  });
  window.addEventListener("keydown", event => {
    if (document.querySelector("dialog[open]") || event.altKey || event.metaKey || event.ctrlKey) return;
    if (event.key === "Escape" && entering) reset();
    if (event.key === "ArrowLeft") enter(progress() < .28 ? "library" : "theatre");
    if (event.key === "ArrowRight") enter(progress() < .28 ? "cafe" : "workshop");
  });
  walk.onclick = () => window.scrollTo({
    top: progress() > .96 ? 0 : scrollY + innerHeight * .72,
    behavior: reduced.matches ? "instant" : "smooth",
  });
  return {enter, reset, draw};
}

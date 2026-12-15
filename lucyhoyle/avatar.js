import { icon } from "./icons.js";

// Original outfit, hair and skin swatches also act as the midtones for each tint.
const travellers = [
  { id: "lucy", name: "Lucy", base: ["#ede8e3", "#a66b39", "#e4a378"] },
  { id: "maya", name: "Maya", base: ["#ad4132", "#1f1919", "#a46242"] },
  { id: "kai", name: "Kai", base: ["#90b8df", "#201b1b", "#dfa782"] },
  { id: "ines", name: "Inès", base: ["#f7cf71", "#201b18", "#ce926e"] },
  { id: "leo", name: "Leo", base: ["#283755", "#392516", "#b97a53"] },
];

const palette = [
  {
    title: ["Outfit", "Tenue"],
    colors: ["#bd3529", "#ed8395", "#6b8964", "#547ba6", "#965e99"],
    names: [["Red", "Rouge"], ["Pink", "Rose"], ["Green", "Vert"], ["Blue", "Bleu"], ["Purple", "Violet"]],
  },
  {
    title: ["Hair", "Cheveux"],
    colors: ["#efb362", "#ad582f", "#744631", "#3a2d32", "#ddd2c6"],
    names: [["Blonde", "Blond"], ["Auburn", "Roux"], ["Brown", "Châtain"], ["Black", "Noir"], ["Silver", "Argent"]],
  },
  {
    title: ["Skin", "Peau"],
    colors: ["#ffcca0", "#e8ac78", "#c98554", "#965633", "#62382c"],
    names: [["Light", "Claire"], ["Peach", "Pêche"], ["Tan", "Hâlée"], ["Brown", "Brune"], ["Deep", "Foncée"]],
  },
];

const sources = new Map();
async function pixels(file) {
  const img = new Image();
  img.src = file;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = img.width;
  canvas.height = img.height;
  const context = canvas.getContext("2d");
  context.drawImage(img, 0, 0);
  return context.getImageData(0, 0, img.width, img.height);
}

function rgb(hex) {
  return hex.slice(1).match(/../g).map(value => parseInt(value, 16));
}

async function render({id, base}, side, choices) {
  const url = `/art/${id}-${side}`;
  if (choices.every(i => i === 0)) return `${url}.webp`;
  if (!sources.has(url)) sources.set(url, Promise.all([pixels(`${url}.webp`), pixels(`${url}.png`)]));
  const [original, mask] = await sources.get(url);
  const {width, height} = original;
  const output = new ImageData(original.data.slice(), width, height);
  const data = output.data;
  for (const [channel, index] of choices.entries()) {
    if (!index) continue;
    const color = rgb(palette[channel].colors[index - 1]);
    const [red, green, blue] = rgb(base[channel]);
    // Preserve the shadows in very dark hair when switching to a light colour.
    const midtone = Math.max(channel === 1 ? 47 : 0, (red + 2 * green + blue) / 4);
    for (let i = 0; i < data.length; i += 4) {
      // Each channel in the companion PNG isolates one material. Blend soft edges
      // and preserve shadows and highlights instead of painting a flat colour.
      const weight = mask.data[i + channel] / 255;
      if (!weight || !data[i+3]) continue;
      const light = (data[i] + 2 * data[i+1] + data[i+2]) / 4;
      for (let c = 0; c < 3; c++) {
        const tinted = light < midtone
          ? color[c] * light / midtone
          : color[c] + (255 - color[c]) * (light - midtone) / (255 - midtone);
        data[i+c] += weight * (tinted - data[i+c]);
      }
    }
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").putImageData(output, 0, 0);
  return canvas.toDataURL();
}

export function avatar(initial) {
  // Previous saves contain only three colour indices, all for Lucy.
  const legacy = /^[0-4]{3}$/.test(initial);
  let saved = legacy ? [0, ...Array.from(initial, n => +n + 1)]
    : /^[0-4][0-5]{3}$/.test(initial) ? Array.from(initial, Number) : [0, 0, 0, 0];
  let revision = 0;
  async function paint([model, ...choices]) {
    const current = ++revision;
    const person = travellers[model];
    const [front, back] = await Promise.all(["front", "back"].map(side => render(person, side, choices)));
    if (revision !== current) return;
    document.querySelectorAll(".front").forEach(img => img.src = front);
    document.querySelectorAll(".sprite img, .rear").forEach(img => img.src = back);
  }
  paint(saved);

  return function customise(panel, language, text, save) {
    let draft = [...saved];
    panel.innerHTML = `
      <h2 id="title">${text("create")}</h2>
      <div class="studio">
        <img class="front" alt="">
        <img class="rear" alt="">
        <button id="turn" aria-pressed="false">${icon("turn")}${text("turn")}</button>
      </div>
      <form class="customise">
        <fieldset class="models"><legend>${text("looks")}</legend>
          ${travellers.map(({id, name}, i) => `
            <label><input type="radio" name="model" value="${i}">
              <span class="portrait"><img src="/art/${id}-front.webp" alt=""></span>${name}
            </label>`).join("")}
        </fieldset>
        <div class="colours"></div>
      </form>
      <div class="actions">
        <button id="shuffle" title="${text("shuffle")}" aria-label="${text("shuffle")}">${icon("shuffle")}</button>
        <button class="action">${text("save")}${icon("next")}</button>
      </div>`;
    const form = panel.querySelector("form");
    function refresh() {
      form.elements.model.value = String(draft[0]);
      const { base } = travellers[draft[0]];
      panel.querySelector(".colours").innerHTML = palette.map(({title, colors, names}, i) => `
        <fieldset><legend>${title[language]}</legend>
          ${[base[i], ...colors].map((color, j) => `
            <input type="radio" name="colour${i}" data-channel="${i}" value="${j}" style="--color:${color}"
              aria-label="${j ? names[j-1][language] : text("original")}"
              ${draft[i+1] === j ? "checked" : ""}>`).join("")}
        </fieldset>`).join("");
      paint(draft);
    }
    refresh();
    form.onchange = ({target}) => {
      if (target.name === "model") {
        draft = [+target.value, 0, 0, 0];
        refresh();
      } else {
        draft[Number(target.dataset.channel) + 1] = +target.value;
        paint(draft);
      }
    };
    panel.querySelector("#turn").onclick = ({currentTarget}) => {
      const turned = panel.querySelector(".studio").classList.toggle("turned");
      currentTarget.setAttribute("aria-pressed", String(turned));
    };
    panel.querySelector("#shuffle").onclick = () => {
      const different = (draft[0] + 1 + Math.floor(Math.random() * (travellers.length - 1))) % travellers.length;
      draft = [different, ...palette.map(({colors}) => Math.floor(Math.random() * (colors.length + 1)))];
      refresh();
    };
    panel.querySelector(".action").onclick = () => {
      saved = draft;
      save(saved.join(""));
    };
    return () => {
      if (draft !== saved) paint(saved);
    };
  };
}

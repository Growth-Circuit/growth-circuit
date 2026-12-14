// Each colour channel in the mask is one independently tintable part.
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
  img.src = `/art/${file}`;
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

async function render(side, choices) {
  if (choices.every(i => i === 0)) return `/art/${side}.webp`;
  if (!sources.has(side)) sources.set(side, Promise.all([pixels(`${side}.webp`), pixels(`${side}-mask.png`)]));
  const [original, mask] = await sources.get(side);
  const {width, height} = original;
  const output = new ImageData(original.data.slice(), width, height);
  const data = output.data;
  for (const [channel, index] of choices.entries()) {
    if (!index) continue;
    const color = rgb(palette[channel].colors[index]);
    const base = rgb(palette[channel].colors[0]);
    for (let i = 0; i < data.length; i += 4) {
      if (!mask.data[i + channel] || !data[i+3]) continue;
      // Keep the painted highlights, shadows and ink outlines.
      const intensity = data[i] / base[0];
      for (let c = 0; c < 3; c++) {
        data[i+c] = color[c] * intensity + (data[i+c] - base[c] * intensity) * 0.55;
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
  let saved = palette.map(({colors}, i) => colors[initial?.[i]] ? Number(initial[i]) : 0);
  let revision = 0;
  async function paint(choices) {
    const current = ++revision;
    const [front, back] = await Promise.all([render("front", choices), render("back", choices)]);
    if (revision !== current) return;
    document.querySelectorAll(".front").forEach(img => img.src = front);
    document.querySelectorAll(".sprite img").forEach(img => img.src = back);
  }
  paint(saved);

  return function customise(panel, language, text, save) {
    const draft = [...saved];
    panel.innerHTML = `
      <h2 id="title">${text("create")}</h2>
      <div class="customise">
        <img class="front" src="${document.querySelector(".front").src}" alt="">
        <form>
          ${palette.map(({title, colors, names}, i) => `
            <fieldset><legend>${title[language]}</legend>
              ${colors.map((color, j) => `
                <input type="radio" name="${i}" value="${j}" style="--color:${color}"
                  aria-label="${names[j][language]}" ${draft[i] === j ? "checked" : ""}>`).join("")}
            </fieldset>`).join("")}
        </form>
      </div>
      <button class="action">${text("save")}</button>`;
    panel.querySelector("form").onchange = ({target}) => {
      draft[target.name] = Number(target.value);
      paint(draft);
    };
    panel.querySelector(".action").onclick = () => {
      saved = draft;
      save(saved.join(""));
    };
    return () => paint(saved);
  };
}

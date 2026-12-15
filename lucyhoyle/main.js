import "@fontsource-variable/nunito";
import "@fontsource-variable/fraunces";
import { avatar } from "./avatar.js";
import { copy } from "./ui.js";
import { escape } from "./escape.js";
import { street } from "./street.js";
import { music } from "./music.js";
import { icon } from "./icons.js";

const $ = selector => document.querySelector(selector);
const rooms = JSON.parse($("#town-content").textContent);
const dialog = $("dialog");
const panel = $("article");
const storageKey = "lucyhoyle.";
function read(key) {
  try { return localStorage.getItem(storageKey + key); } catch { return null; }
}
function remember(key, value) {
  try { localStorage.setItem(storageKey + key, value); } catch { /* Session-only preferences. */ }
}
const initial = read("avatar");
const customise = avatar(initial);
function start(value) {
  $("main").classList.remove("welcome");
  if (value) remember("avatar", value);
}
if (initial) start();
const town = street(openPanel, start);
$("#lucy").onclick = () => {
  start("0000");
  $("#walk").focus({ preventScroll: true });
};
for (const marker of document.querySelectorAll("[data-icon]")) {
  marker.innerHTML = icon(marker.dataset.icon);
}
$("#directions").innerHTML = `<span class="scroll">${copy.walk}</span><span class="swipe">${copy.swipe}</span><span class="back">${copy.back}</span>`;
for (const el of document.querySelectorAll("[data-text]")) el.textContent = copy[el.dataset.text];
for (const key of ["music", "close", "help"]) {
  $(`#${key}`).setAttribute("aria-label", copy[key]);
  $(`#${key}`).title = copy[key];
}
town.draw();

function room(id) {
  const {title, html, links} = rooms[id];
  const banner = id === "about"
    ? `<img class="lucy" src="/art/lucy.webp" alt="Lucy Hoyle">`
    : `<img class="banner" src="/art/${id}-inside.webp" alt="">`;
  return `${banner}
    <div class="eyebrow">${icon(id)}${copy[id]}</div>
    <h2 id="title">${escape(title)}</h2>
    <div class="prose">${html}</div>
    ${links.map(({label, url, path}) => path
      ? `<a href="${escape(path)}">${escape(label)}<span aria-hidden="true">→</span></a>`
      : `<a href="${escape(url)}" target="_blank" rel="noopener noreferrer">${escape(label)}<span aria-hidden="true">↗</span></a>`
    ).join("")}
    <button class="action">${copy.return}</button>`;
}

function openPanel(id) {
  panel.className = id;
  let cleanup;
  function close(destination) {
    dialog.close();
    cleanup?.();
    if (rooms[id]) town.reset();
    if (destination) town.enter(destination);
  }
  if (id === "edit") {
    cleanup = customise(panel, value => {
      start(value);
      close();
    });
  } else if (id === "map") {
    panel.innerHTML = `<h2 id="title">${copy.map}</h2>
      ${Object.entries(rooms).map(([key, value]) => `
        <button class="route" data-room="${key}">
          ${icon(key)}
          ${copy[key]}<small>${escape(value.title)}</small>
          <span aria-hidden="true">→</span>
        </button>`).join("")}`;
    panel.querySelectorAll(".route").forEach(button => button.onclick = () => {
      close(button.dataset.room);
    });
  } else if (id === "help") {
    panel.innerHTML = `<h2 id="title">${copy.welcome}</h2>
      <p>${copy.instructions}</p>
      <details><summary>${copy.inspiration}</summary>
        <figure><img src="/art/street-photo.webp" alt="${copy.inspiration}"><figcaption>© PierreCezard</figcaption></figure>
      </details>
      <button class="action">${copy.return}</button>`;
  } else {
    panel.innerHTML = room(id);
  }
  if (id !== "edit" && id !== "map") panel.querySelector(".action").onclick = () => close();
  $("#close").onclick = () => close();
  dialog.onclick = event => { if (event.target === dialog) close(); };
  dialog.oncancel = event => {
    event.preventDefault();
    close();
  };
  dialog.showModal();
  dialog.scrollTop = 0;
}
for (const id of ["map", "edit", "help"]) $(`#${id}`).onclick = () => openPanel(id);
music($("#music"));
document.fonts.ready.then(town.draw);

for (let i = 0; i < 19; i++) {
  const petal = document.createElement("i");
  petal.style.cssText = `left:${(i*37)%105}%;animation-delay:-${i*3.1}s;animation-duration:${10+i%8}s`;
  $("#petals").append(petal);
}

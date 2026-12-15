import "@fontsource-variable/nunito";
import "@fontsource-variable/fraunces";
import { avatar } from "./avatar.js";
import { copy, rooms } from "./content.js";
import { street } from "./street.js";
import { music } from "./music.js";
import { icon } from "./icons.js";

const $ = selector => document.querySelector(selector);
const dialog = $("dialog");
const panel = $("article");
const languages = $("#languages");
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
let language = read("language") === "fr" ? 1 : 0;
const text = key => copy[key][language];

function translate() {
  document.documentElement.lang = language ? "fr" : "en";
  document.title = `Lucy Hoyle — ${text("tagline")}`;
  $("#code").textContent = language ? "FR" : "EN";
  $("#directions").innerHTML = `<span class="scroll">${text("walk")}</span><span class="swipe">${text("swipe")}</span><span class="back">${text("back")}</span>`;
  for (const el of document.querySelectorAll("[data-text]")) el.textContent = text(el.dataset.text);
  for (const key of ["music", "language", "close", "help", "flag"]) {
    $(`#${key}`).setAttribute("aria-label", text(key));
    $(`#${key}`).title = text(key);
  }
  town.draw();
}

function menu(show) {
  languages.hidden = !show;
  $("#language").setAttribute("aria-expanded", String(show));
}
function changeLanguage(next) {
  menu(false);
  language = Number(next === "fr");
  remember("language", next);
  translate();
  $(".pole .flag").animate(
    [{transform:"translateY(75%)", opacity:0}, {transform:"translateY(0)", opacity:1}],
    {duration:matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500},
  );
}
$("#flag").onclick = () => changeLanguage(language ? "en" : "fr");
$("#language").onclick = () => menu(languages.hidden);
for (const option of languages.children) option.onclick = () => {
  changeLanguage(option.dataset.lang);
  $("#language").focus();
};
document.addEventListener("click", event => {
  if (!event.target.closest(".settings")) menu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !languages.hidden) {
    menu(false);
    $("#language").focus();
  }
});

function room(id) {
  const {title, description, links} = rooms[id];
  const banner = id === "about"
    ? `<img class="lucy" src="/art/lucy.webp" alt="Lucy Hoyle">`
    : `<img class="banner" src="/art/${id}-inside.webp" alt="">`;
  return `${banner}
    <div class="eyebrow">${icon(id)}${text(id)}</div>
    <h2 id="title">${title[language]}</h2>
    <p>${description[language]}</p>
    ${links.map(link => `<a href="${link[2]}" target="_blank" rel="noopener noreferrer">${link[language]}<span aria-hidden="true">↗</span></a>`).join("")}
    <button class="action">${text("return")}</button>`;
}

function openPanel(id) {
  menu(false);
  panel.className = id;
  let cleanup;
  function close(destination) {
    dialog.close();
    cleanup?.();
    if (rooms[id]) town.reset();
    if (destination) town.enter(destination);
  }
  if (id === "edit") {
    cleanup = customise(panel, language, text, value => {
      start(value);
      close();
    });
  } else if (id === "map") {
    panel.innerHTML = `<h2 id="title">${text("map")}</h2>
      ${Object.entries(rooms).map(([key, value]) => `
        <button class="route" data-room="${key}">
          ${icon(key)}
          ${text(key)}<small>${value.title[language]}</small>
          <span aria-hidden="true">→</span>
        </button>`).join("")}`;
    panel.querySelectorAll(".route").forEach(button => button.onclick = () => {
      close(button.dataset.room);
    });
  } else if (id === "help") {
    panel.innerHTML = `<h2 id="title">${text("welcome")}</h2>
      <p>${text("instructions")}</p><p>${text("tip")}</p>
      <details><summary>${text("inspiration")}</summary>
        <figure><img src="/art/street-photo.webp" alt="${text("inspiration")}"><figcaption>© PierreCezard</figcaption></figure>
      </details>
      <button class="action">${text("return")}</button>`;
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
translate();
document.fonts.ready.then(town.draw);

for (let i = 0; i < 19; i++) {
  const petal = document.createElement("i");
  petal.style.cssText = `left:${(i*37)%105}%;animation-delay:-${i*3.1}s;animation-duration:${10+i%8}s`;
  $("#petals").append(petal);
}

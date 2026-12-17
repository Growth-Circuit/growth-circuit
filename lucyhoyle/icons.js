import {
  ArrowRight, BookOpen, Bot, Coffee, createElement, Dices, Drama, Landmark,
  Map, Palette, Pencil, RefreshCw, UserRoundPlus,
} from "lucide";

const icons = {
  agents: Bot,
  library: BookOpen, theatre: Drama, cafe: Coffee, workshop: Palette, about: Landmark,
  map: Map, edit: Pencil, create: UserRoundPlus, next: ArrowRight, shuffle: Dices, turn: RefreshCw,
};

export function icon(name) {
  const svg = createElement(icons[name]);
  svg.setAttribute("aria-hidden", "true");
  return svg.outerHTML;
}

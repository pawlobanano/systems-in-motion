import { icon } from "./icons.js";

const REST = 250;
const LIMIT = 400;

export function upright(dialog, { allow, words, opened, ready, closed }) {
  dialog.firstElementChild.prepend(icon("turn"));
  const turned = () => getComputedStyle(dialog).getPropertyValue("--turned").trim() === "1";
  const size = () => `${innerWidth}x${innerHeight}`;
  let home = turned() ? "" : size();
  let back = false;
  let fresh = false;
  let rest = 0;
  let limit = 0;
  let round = 0;

  function quit() {
    clearTimeout(rest);
    clearTimeout(limit);
    rest = limit = 0;
    back = false;
    round++;
  }

  function reveal() {
    if (!back) return;
    quit();
    dialog.getBoundingClientRect();
    dialog.close();
  }

  function prepare() {
    clearTimeout(rest);
    rest = 0;
    fresh = false;
    const mine = ++round;
    ready(() => mine === round && reveal(), size() !== home);
  }

  function check() {
    if (turned()) {
      if (back) {
        quit();
        opened();
      } else if (!dialog.open && allow()) {
        const { title, text } = words();
        dialog.querySelector("h2").textContent = title;
        dialog.querySelector("p").textContent = text;
        dialog.showModal();
        opened();
      }
      return true;
    }
    if (!dialog.open) {
      home = size();
      return false;
    }
    if (!back) {
      back = true;
      limit = setTimeout(() => {
        if (fresh) prepare();
        reveal();
      }, LIMIT);
    }
    fresh = true;
    clearTimeout(rest);
    rest = size() === home ? setTimeout(prepare, REST) : 0;
    return true;
  }

  dialog.addEventListener("cancel", (event) => event.preventDefault());
  dialog.addEventListener("close", () => {
    if (turned()) dialog.showModal();
    else {
      quit();
      home = size();
      closed();
    }
  });

  return { check, opened: () => dialog.open, covers: () => dialog.open && !back };
}

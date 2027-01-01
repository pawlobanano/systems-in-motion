import { element } from "./dom.js";

export function notice({ title, text, button }, act) {
  return element("div", { className: "notice" }, element("h2", { textContent: title }), element("p", { textContent: text }), button && element("button", { type: "button", textContent: button, onclick: act }));
}

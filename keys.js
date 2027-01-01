import { element, fill } from "./dom.js";
import { icon } from "./icons.js";
import { lettersOn } from "./letters.js";
import { modal } from "./modal.js";

const WIDTH = 700;

export const titled = (name, key) => (/^[a-z/?]$/i.test(key) && !lettersOn() ? name : `${name} (${key})`);

export function named(button, name, key) {
  button.ariaLabel = name;
  button.title = titled(name, key);
}

export function keys(text) {
  const scene = [["Q", text.hold], [text.space, text.pause], ["R", text.replay], [", .", text.event], ["C ← →", text.compare], ["E ← →", text.pull]];
  const page = [["← →", text.step], ["F", text.large], ["L", text.mode], ["/", text.list], ["?", text.help], ["Esc", text.leave]];
  return [scene, page];
}

export function keyboard(read, { closed, show }) {
  const title = element("h2", { id: "keys-title" });
  const shut = element("button", { type: "button", className: "proof-close", onclick: () => frame.close() }, icon("x"));
  const off = element("p", { className: "keys-off" });
  const lists = element("div", { className: "keys-lists" });
  const more = element("button", {
    type: "button",
    className: "proof-check",
    onclick: () => {
      dialog.addEventListener("close", show, { once: true });
      frame.close();
    },
  });
  const dialog = element("dialog", { className: "keys-card" }, element("header", { className: "proof-head" }, icon("keyboard"), element("div", {}, title), shut), off, lists, element("footer", { className: "keys-foot" }, more));
  dialog.setAttribute("aria-labelledby", title.id);
  document.body.append(dialog);
  const frame = modal(dialog, { closed, spare: () => document.querySelector('.tool[data-part="hints"]') });
  const row = ([key, words]) => element("div", {}, element("dt", {}, ...key.split(" ").map((name) => element("kbd", { textContent: name }))), element("dd", { textContent: words }));

  function hand({ title, lines }, tie) {
    const rows = lines.map(([act, words]) => element("div", {}, element("dt", { textContent: tie(act) }), element("dd", { textContent: tie(words) })));
    return element("section", { className: "keys-hand" }, element("h3", { textContent: title }), element("dl", {}, ...rows));
  }

  function open() {
    if (dialog.open) return;
    const { text, tie } = read();
    title.textContent = text.title;
    shut.title = shut.ariaLabel = text.close;
    more.textContent = text.show;
    off.hidden = lettersOn();
    off.textContent = tie(text.off);
    fill(lists, ...keys(text).map((rows) => element("dl", {}, ...rows.map(([key, words]) => row([key, tie(words)])))), hand(text.hand, tie));
    frame.open(() => {
      const width = Math.min(Math.max(WIDTH, innerWidth * 0.38), innerWidth - 32);
      return { left: (innerWidth - width) / 2, top: innerHeight / 2, width, height: innerHeight - 32 };
    });
  }

  return { open, close: frame.close, opened: frame.opened, covers: frame.covers };
}

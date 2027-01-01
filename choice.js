import { element, fill } from "./dom.js";
import { icon } from "./icons.js";

const sign = ({ code, glyph }) => element("span", { className: "sign", ariaHidden: "true" }, code ?? icon(glyph));

export function tool(button, glyph, name) {
  fill(button, sign({ glyph }), element("span", { className: "name", textContent: name }));
  button.ariaLabel = name;
  button.title = name;
}

export function toggle(button, glyph, { name, line, hint = "" }, on, words) {
  fill(
    button,
    sign({ glyph }),
    element("span", { className: "name", textContent: name }, line && element("small", { textContent: line })),
    element("span", { className: "value", textContent: on ? words.on : words.off }),
  );
  button.ariaLabel = name;
  button.title = hint;
  button.ariaChecked = String(on);
}

export function choice(part, glyph, options, pick, last) {
  const made = [...document.querySelectorAll(`.choice[data-part="${part}"]`)].map((host) => {
    const folded = host.closest(".tray");
    const opener = element("button", { className: "tool", type: "button", ariaHasPopup: "menu", ariaExpanded: "false" });
    const rows = options.map(({ id, lang }) => element("button", { type: "button", role: "menuitemradio", tabIndex: -1, lang: lang ?? "", onclick: () => pick(id) }));
    const list = element("div", { className: "list", role: "menu" }, ...rows, !folded && last);
    fill(host, opener, list);
    return { opener, list, rows, topic: folded && glyph };
  });

  return (value, name, words) => {
    const now = options.find(({ id }) => id === value);
    for (const { opener, list, rows, topic } of made) {
      fill(opener, sign(topic ? { glyph: topic } : now), element("span", { className: "name", textContent: name }), element("span", { className: "value", textContent: now.short ?? words[value] }), icon("down"));
      opener.ariaLabel = `${name}: ${words[value]}${now.code ? ` (${now.code})` : ""}`;
      opener.title = opener.ariaLabel;
      list.ariaLabel = name;
      rows.forEach((row, i) => {
        row.ariaChecked = String(options[i] === now);
        fill(row, sign(options[i]), element("span", { className: "name", textContent: words[options[i].id] }), icon("check"));
      });
    }
  };
}

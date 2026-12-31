import { element } from "./dom.js";
import { icon } from "./icons.js";

const SHOWN = 2000;

const list = (name, rows) => rows.length > 0 && [`${name}:`, ...rows.map((row) => `- ${row}`)].join("\n");

export function plain(p, ui) {
  return [
    p.title,
    p.takeaway && `${ui.point}: ${p.takeaway}`,
    p.lead,
    list(ui.watch, p.watch),
    ...p.body,
    list(ui.sources, p.cited.map((source) => `${source.title}\n  ${source.url}`)),
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const cite = ({ quote, title, url }) => `“${quote}”\n${title}\n${url}`;

function select(box, text) {
  const held = document.activeElement;
  const area = element("textarea", { value: text, readOnly: true });
  box.append(area);
  area.focus({ preventScroll: true });
  area.setSelectionRange(0, text.length);
  const done = document.execCommand("copy");
  area.remove();
  held.focus({ preventScroll: true });
  return done;
}

export function write(box, text) {
  if (!navigator.clipboard) return select(box, text);
  return navigator.clipboard.writeText(text).then(
    () => true,
    () => false,
  );
}

export function worded(name, ui, text) {
  const copy = copier(name, ui, text);
  copy.classList.add("worded");
  copy.children[0].append(element("span", { className: "link-words" }, name));
  return copy;
}

export function copier(name, ui, text, glyph = "copy", missed) {
  const button = element("button", { type: "button", title: name, ariaLabel: name }, icon(glyph), icon("check"));
  const said = element("span", { role: "status" });
  const box = element("span", { className: "copy" }, button, said);
  let timer = 0;
  button.onclick = async () => {
    const words = typeof text === "function" ? text() : text;
    const done = await write(box, words);
    if (!done && missed) return missed(words);
    clearTimeout(timer);
    box.classList.toggle("done", done);
    said.textContent = done ? ui.done : ui.failed;
    timer = setTimeout(() => {
      box.classList.remove("done");
      said.textContent = "";
    }, SHOWN);
  };
  return box;
}

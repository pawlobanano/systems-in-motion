import { cite, copier } from "./copy.js";
import { element, fill, link } from "./dom.js";
import { icon } from "./icons.js";
import { modal } from "./modal.js";
import { sag } from "./sag.js";

const WHOLE = 8;
const EDGE = 5;

const encode = (words) => encodeURIComponent(words.join(" ")).replaceAll("-", "%2D");

export function quoteLink(url, quote, lead = EDGE) {
  const words = quote.trim().split(/\s+/);
  const text = words.length > WHOLE ? `${encode(words.slice(0, lead))},${encode(words.slice(Math.max(lead, words.length - EDGE)))}` : encode(words);
  return `${url}${url.includes("#") ? "" : "#"}:~:text=${text}`;
}

export function proof(read, closed, verify) {
  const title = element("h2");
  const where = element("p", { className: "proof-where" });
  const shut = element("button", { type: "button", className: "proof-close", onclick: (event) => event.detail < 2 && frame.close() }, icon("x"));
  const list = element("div", { className: "proof-list", tabIndex: -1 });
  const again = element("button", { type: "button", className: "proof-check", onclick: (event) => event.detail < 2 && run() });
  const sum = element("span", { className: "proof-sum", role: "status" });
  const notes = element("p", { className: "proof-notes" });
  const foot = element("footer", { className: "proof-foot" }, verify && element("div", { className: "proof-bar" }, again, sum), notes);
  const head = element("header", { className: "proof-head" }, icon("quote"), element("div", {}, title, where), shut);
  const dialog = element("dialog", { className: "proof" }, element("div", { className: "proof-box" }, head, list, foot));
  document.body.append(dialog);
  let context = null;
  let turn = 0;

  function row(item, label) {
    return element(
      "div",
      { className: "proof-item" },
      element("p", { className: "proof-claim", textContent: item.claim }),
      element(
        "figure",
        { className: "proof-cite" },
        element("figcaption", {}, element("span", {}, element("b", { className: "proof-number", textContent: item.number }), " ", label), element("span", { className: "proof-mark", role: "status" }), copier(context.copy.quote, context.copy, cite(item))),
        element("blockquote", { lang: item.lang, textContent: item.quote }),
      ),
      element("p", { className: "proof-source", lang: item.lang }, link(quoteLink(item.url, item.quote, item.lead), item.title)),
    );
  }

  function note(parts) {
    fill(notes, ...parts.flatMap((part, i) => [i > 0 && " · ", element("span", { textContent: part })]));
  }

  function busy(on) {
    again.style.minWidth = on ? `${again.offsetWidth}px` : "";
    again.disabled = on;
    fill(again, icon("replay"), on ? context.text.checking : context.text.check);
  }

  function mark(results) {
    [...list.children].forEach((item, i) => {
      item.dataset.check = results[i] ?? "";
      item.querySelector(".proof-mark").textContent = context.text.marks[results[i]] ?? "";
    });
  }

  function aim(numbers) {
    const wanted = numbers?.split(" ") ?? [];
    const rows = [...list.children].filter((item, i) => wanted.includes(context.items[i].number));
    for (const item of rows) item.classList.add("aimed");
    list.scrollTop = rows.length > 0 ? rows[0].offsetTop + 2 * rows[0].clientTop - list.offsetTop : 0;
  }

  function rest() {
    turn += 1;
    busy(false);
    mark([]);
    for (const item of list.children) item.classList.remove("aimed");
    sum.textContent = "";
    sum.dataset.tone = "";
    note(context.foot);
  }

  function show(results) {
    const count = (kind) => results.filter((result) => result === kind).length;
    const found = count("found");
    mark(results);
    sum.textContent = context.text.summary(found, results.length, count("unknown"));
    sum.dataset.tone = count("missing") > 0 ? "missing" : found === results.length ? "found" : "unknown";
    note(found === results.length ? context.fresh() : context.foot);
  }

  async function run() {
    const mine = turn;
    const { items } = context;
    const held = document.activeElement === again;
    if (held) list.focus();
    busy(true);
    const results = await verify(items).catch(() => items.map(() => "unknown"));
    if (mine !== turn || !dialog.open) return;
    show(results);
    busy(false);
    if (held && document.activeElement === list) again.focus();
  }

  function open(place, numbers) {
    if (dialog.open) return;
    context = read();
    dialog.ariaLabel = context.text.title;
    title.textContent = context.text.title;
    where.textContent = context.where;
    shut.ariaLabel = context.text.close;
    shut.title = context.text.close;
    fill(list, ...context.items.map((item) => row(item, context.text.quote)));
    rest();
    frame.open(place);
    aim(numbers);
    list.focus();
  }

  const frame = modal(dialog, {
    closed,
    closing: () => {
      if (!dialog.open) rest();
    },
    spare: () => document.querySelector(".proof-chip"),
  });
  sag(dialog, { box: dialog.firstElementChild, list, close: frame.close });
  again.addEventListener("keydown", (event) => {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  });

  return { open, close: frame.close, opened: frame.opened, covers: frame.covers };
}

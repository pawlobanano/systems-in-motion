import { layer } from "./back.js";

const OPEN = '[aria-expanded="true"]';

export function tray(bar, opened) {
  const panel = (opener) => opener.nextElementSibling;
  const items = (list) => [...list.querySelectorAll('[role="menuitemradio"]')];
  const shown = () => [...bar.querySelectorAll(OPEN)];
  let width = innerWidth;
  let forget = null;

  function track() {
    if (shown().length === 0) {
      forget?.();
      forget = null;
    } else forget ??= layer(() => close());
  }

  function shut(opener) {
    const held = panel(opener).contains(document.activeElement);
    opener.ariaExpanded = "false";
    if (held) opener.focus();
  }

  const holds = (opener, node) => opener.contains(node) || panel(opener).contains(node);

  function close(kept) {
    const gone = shown().filter((opener) => !holds(opener, kept));
    for (const opener of gone.reverse()) shut(opener);
    track();
    return gone.length > 0;
  }

  function leave(node) {
    if (!shown().some((opener) => holds(opener, node))) close();
  }

  function rescue(held) {
    if (held.offsetParent) return;
    const all = [...bar.querySelectorAll("a, button")];
    const seen = all.filter((control) => control.offsetParent);
    (seen.find((control) => all.indexOf(control) > all.indexOf(held)) ?? seen.at(-1)).focus();
  }

  function open(opener) {
    close(opener);
    opener.ariaExpanded = "true";
    track();
    items(panel(opener))
      .find((item) => item.ariaChecked === "true" && item.parentElement === panel(opener))
      ?.focus();
    opened();
  }

  function escape() {
    const last = shown().at(-1);
    if (!last) return false;
    shut(last);
    track();
    last.focus();
    return true;
  }

  bar.addEventListener("click", (event) => {
    if (event.target.closest('[role="menuitemradio"]')) escape();
    const opener = event.target.closest("[aria-expanded]");
    if (!opener) return;
    if (opener.matches(OPEN)) {
      shut(opener);
      track();
    } else open(opener);
  }, true);
  bar.addEventListener("keydown", (event) => {
    const { key, target } = event;
    if (event.repeat && (key === "Enter" || key === " ")) event.preventDefault();
    const list = target.closest('[role="menu"]');
    if (!list) {
      if (key !== "ArrowDown" || target.ariaHasPopup !== "menu" || !target.ariaExpanded) return;
      event.preventDefault();
      open(target);
      return;
    }
    if (key === "Escape") return;
    event.stopPropagation();
    if (key === "Tab") escape();
    const all = items(list);
    const at = all.indexOf(target);
    const next = { ArrowDown: (at + 1) % all.length, ArrowUp: (at || all.length) - 1, Home: 0, End: all.length - 1 }[key];
    if (next === undefined) return;
    event.preventDefault();
    all[next].focus();
  });
  bar.addEventListener("focusout", ({ relatedTarget, target }) => (relatedTarget ? leave(relatedTarget) : rescue(target)));
  addEventListener("pointerdown", (event) => leave(event.target), true);
  addEventListener("resize", () => {
    if (innerWidth === width) return;
    width = innerWidth;
    close();
    if (bar.contains(document.activeElement)) rescue(document.activeElement);
  });

  return { close: () => close(), escape, opened: () => shown().length > 0 };
}

import { element } from "./dom.js";

export const EMBLEMS = {
  "load-balancing": '<path d="M2 12h20M2 12h5c4.5 0 4-7 9-7h6M7 12c4.5 0 4 7 9 7h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  "circuit-breaker": '<path d="M13.5 1.5 5 13.5h5.5L9 22.5l10-13h-6z" fill="currentColor" stroke="currentColor" stroke-width="1" stroke-linejoin="round"/>',
  "thundering-herd": '<path d="M12 1v5.5M12 23v-5.5M1 12h5.5M23 12h-5.5M9.4 4.3 12 7l2.6-2.7M9.4 19.7 12 17l2.6 2.7M4.3 9.4 7 12l-2.7 2.6M19.7 9.4 17 12l2.7 2.6" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>',
  guard: '<path d="M3 21V4.5a1.5 1.5 0 0 1 3 0V21z" fill="currentColor"/><path d="M6 7.5h16v5H6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="m9 12.5 3-5h3l-3 5zM15.5 12.5l3-5h3l-3 5z" fill="currentColor"/>',
  "transactional-outbox": '<path d="M4 4h16v16H4z" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="0.1 3.1"/><path fill-rule="evenodd" d="M4.5 4.5h15v15h-15zM7 8v8h10V8z" fill="currentColor"/><path d="m8.3 9.8 3.7 2.9 3.7-2.9" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>',
};

export function emblem(id) {
  const node = element("span", { className: "emblem", ariaHidden: "true" });
  node.dataset.lesson = id;
  node.innerHTML = `<svg viewBox="0 0 24 24">${EMBLEMS[id]}</svg>`;
  return node;
}

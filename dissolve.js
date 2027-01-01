const CALM = matchMedia("(prefers-reduced-motion: reduce)");

export function dissolve(change) {
  if (CALM.matches || !document.startViewTransition) return change();
  document.startViewTransition(change).ready.catch(() => {});
}

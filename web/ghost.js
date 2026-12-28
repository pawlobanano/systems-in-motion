const LIMIT = 600;

export function ghost(target, { inside = null, press = false } = {}) {
  let at = null;
  const recent = (event) => at !== null && event.timeStamp - at < LIMIT;
  target.addEventListener("pointerdown", () => (at = null), true);
  target.addEventListener("keydown", () => (at = null), true);
  if (press) target.addEventListener("mousedown", (event) => recent(event) && event.isTrusted && event.preventDefault(), true);
  target.addEventListener(
    "click",
    (event) => {
      if (at === null || !event.isTrusted) return;
      const late = !recent(event);
      at = null;
      if (late || (inside && !inside.contains(event.target))) return;
      event.stopPropagation();
      if (!inside) event.preventDefault();
    },
    true,
  );
  return { arm: (time) => (at = time), renew: (time) => at !== null && (at = time) };
}

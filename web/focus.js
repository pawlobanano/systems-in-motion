let reached = null;

export function follow(target) {
  target.addEventListener("focusin", (event) => (reached = event.target.matches(":focus-visible") ? event.target : null), true);
  target.addEventListener("pointerdown", (event) => reached?.contains(event.target) && (reached = null), true);
}

export const takesSpace = (node) => node === reached && node.matches("button");

export const held = () => (document.activeElement === reached ? reached : null);

export function goOn(from) {
  from.tabIndex = -1;
  from.focus({ preventScroll: true });
  from.hidden = true;
  void from.offsetWidth;
  from.hidden = false;
  from.removeAttribute("tabindex");
}

export function wayBack(spare = () => null) {
  const from = held();
  return () => {
    if (from) (from.isConnected ? from : spare())?.focus({ preventScroll: true });
    else document.activeElement?.blur();
  };
}

export function steady(box, draw) {
  const controls = () => [...box.querySelectorAll("button, input")];
  const at = controls().indexOf(held());
  draw();
  controls()[at]?.focus({ preventScroll: true });
}

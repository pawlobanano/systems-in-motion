export function lull(box, engine) {
  function slow(on) {
    engine.diorama.slow = on;
    document.body.classList.toggle("reading", on);
  }

  box.addEventListener("pointerover", ({ pointerType, target }) => {
    if (pointerType === "mouse") slow(!target.closest(".watch, .alt, .called"));
  });
  box.addEventListener("pointerleave", () => slow(false));
  return () => slow(false);
}

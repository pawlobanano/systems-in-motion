const SETTLE = 160;
const META = new Set(["offset", "computedOffset", "easing", "composite"]);

async function settle(animation) {
  const { target, pseudoElement } = animation.effect;
  const keys = [...new Set(animation.effect.getKeyframes().flatMap(Object.keys))].filter((key) => !META.has(key));
  const read = () => {
    const style = getComputedStyle(target, pseudoElement);
    return Object.fromEntries(keys.map((key) => [key, style[key]]));
  };
  const from = read();
  animation.cancel();
  await target.animate([from, read()], { duration: SETTLE, easing: "ease-out", pseudoElement }).finished;
}

const running = () => document.getAnimations().filter((animation) => animation.animationName?.startsWith("nudge-"));

export function nudge(able) {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  let plays = false;
  let played = false;

  function calm() {
    if (!plays) return;
    plays = false;
    Promise.allSettled(running().map(settle)).then(() => root.removeAttribute("data-nudge"));
  }

  return {
    name: "panel",
    once: true,
    ready: () => (played ? plays : !still.matches) && able(),
    show(on) {
      if (!on) return calm();
      if (plays) return;
      plays = played = true;
      root.toggleAttribute("data-nudge", true);
      Promise.allSettled(running().map(({ finished }) => finished)).then(calm);
      addEventListener("pointerdown", calm, { once: true, capture: true, passive: true });
    },
  };
}

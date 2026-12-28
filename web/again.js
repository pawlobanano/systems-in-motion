import { ghost } from "./ghost.js";
import { tap } from "./tap.js";

export function again(target) {
  const guard = ghost(window);
  tap(
    target,
    (event) => event.pointerType !== "mouse",
    (event, count) => {
      if (count < 2) return;
      guard.arm(event.timeStamp);
      event.target.closest("button")?.click();
    },
    () => {},
  );
}

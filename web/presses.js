import { JITTER, tap } from "./tap.js";

const lent = ({ isTrusted }) => isTrusted === false;

export function presses(stage, { cards, space, face, hushed, home, escape, menu }) {
  let down = null;
  let blank = false;
  const near = (event) => down && Math.hypot(event.clientX - down.x, event.clientY - down.y) <= JITTER;

  stage.addEventListener("pointerdown", (event) => (down = lent(event) ? null : { x: event.clientX, y: event.clientY, mouse: event.pointerType === "mouse" }));
  stage.addEventListener("pointerup", (event) => {
    if (event.button === 0 && !face.on && !hushed() && !cards.touching(event) && near(event)) cards.press(event);
  });
  stage.addEventListener("mousedown", (event) => event.detail > 1 && event.preventDefault());
  stage.addEventListener("dblclick", (event) => {
    if (down?.mouse && near(event) && !cards.at(event)) home();
  });
  tap(
    stage,
    cards.touching,
    (event, count) => {
      if (hushed()) return void (blank = false);
      const id = cards.at(event);
      const scene = space.frame() && !space.hidden();
      const twice = count === 2 && blank && !id;
      blank = !id;
      if (blank) escape();
      if (!id || !scene) cards.pinned.clear();
      else cards.open(id, event.timeStamp);
      if (twice && scene) home();
    },
    menu,
  );
}

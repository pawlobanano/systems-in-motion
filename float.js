import { spring } from "./spring.js";

const NIL = 1;
const LONGEST = 0.05;

export function float(draw) {
  let value = 0;
  let run = null;

  return {
    value: () => value,
    moves: () => Boolean(run),
    set(next) {
      run = null;
      draw((value = next));
    },
    to(goal, { speed = 0, response = 0.32 } = {}, landed = () => {}) {
      const side = Math.sign(goal - value);
      const body = spring(value, { response, rest: NIL / 2 });
      body.kick(speed);
      body.to(goal);
      let last = performance.now();
      const own = (run = (now) => {
        if (run !== own) return;
        const moves = body.step(Math.min(LONGEST, Math.max(0, now - last) / 1000));
        last = now;
        const over = (body.value() - goal) * side >= -NIL;
        if (!moves || over) run = null;
        draw((value = run ? body.value() : goal));
        if (run) requestAnimationFrame(own);
        else landed();
      });
      requestAnimationFrame(own);
    },
  };
}

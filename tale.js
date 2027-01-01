export const FROM = 5.2;
export const BEFORE = 6.5;
export const CRASH = 7;
export const STOP = 8.4;
export const ARRIVES = 10.9;
const EASE = 0.6;
const LEAST = 0.2;
const CALM = 1.6;
const LEAN = 0.5;
const EVERY = 4;
const TIMES = 2;
const SHOWN = 2.4;
const NEAR = 0.05;

export const pace = (t, stop = STOP) => Math.max(LEAST, Math.min(1, (stop - t) / EASE));

export function tale({ still = false, stop = STOP, leads = true } = {}) {
  let phase = "plays";
  let calm = 0;
  let leans = leads ? 0 : TIMES;
  let leant = false;
  let shown = 0;
  let stood = false;

  const over = (t) => phase !== "plays" && phase !== "falls" && t > stop - LEAN - NEAR;

  function lean(dt, busy) {
    if (busy) {
      calm = 0;
      leans = TIMES;
      return null;
    }
    if (leans >= TIMES) return null;
    calm += dt;
    if (!leant && calm >= CALM) {
      leant = true;
      return stop - LEAN;
    }
    if (!leant || calm < CALM + LEAN) return null;
    leant = false;
    leans++;
    calm = CALM - EVERY;
    return stop;
  }

  function look(t, dt) {
    if (t >= CRASH) phase = "stopped";
    if (Math.abs(t - BEFORE) > NEAR) return {};
    const waited = shown >= SHOWN;
    shown += dt;
    return { waits: true, fades: !waited && shown >= SHOWN };
  }

  return {
    phase: () => phase,
    over,
    from: () => (still ? (leads ? BEFORE : stop) : FROM),
    step({ t, dt, stands, gripped }) {
      const pressed = stood && !stands;
      stood = stands;
      if (phase === "plays" || phase === "falls") {
        if (still && stands) return look(t, dt);
        if (leads && t >= CRASH) phase = "falls";
        if (t < stop) return { pace: pace(t, stop) };
        phase = "stopped";
        return { stop: true };
      }
      if (phase === "stopped" && t < CRASH) phase = "whole";
      if (pressed && over(t)) return { again: true };
      if (!stands) return t < stop ? { pace: pace(t, stop) } : { stop: true };
      return phase === "stopped" ? { to: lean(dt, gripped), waits: leans < TIMES } : {};
    },
  };
}

export function spring(value = 0, { response = 0.3, damping = 1, rest = 0.001 } = {}) {
  let target = value;
  let speed = 0;
  let rate = 0;
  let drag = 0;
  let turn = 0;

  function tune(next) {
    const ratio = Math.min(next.damping ?? damping, 1);
    rate = (2 * Math.PI) / (next.response ?? response);
    drag = ratio * rate;
    turn = rate * Math.sqrt(1 - ratio * ratio);
  }

  tune({});
  return {
    value: () => value,
    to(next, tuning = {}) {
      target = next;
      tune(tuning);
    },
    shift(by) {
      value += by;
      target += by;
    },
    kick(extra) {
      speed += extra;
    },
    set(next) {
      value = target = next;
      speed = 0;
    },
    step(dt) {
      const gap = value - target;
      const fade = Math.exp(-drag * dt);
      const cos = Math.cos(turn * dt);
      const sin = turn ? Math.sin(turn * dt) / turn : dt;
      value = target + fade * (gap * cos + (speed + drag * gap) * sin);
      speed = fade * (speed * cos - (drag * speed + rate * rate * gap) * sin);
      if (Math.hypot(value - target, speed / rate) >= rest) return true;
      value = target;
      speed = 0;
      return false;
    },
  };
}

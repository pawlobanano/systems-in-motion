export function idle({ quiet = 180000, away = 60000 } = {}) {
  let end = Infinity;
  let focused = true;
  let hidden = false;
  let wake = false;
  return {
    input(now) {
      if (hidden) wake = true;
      else end = now + (focused ? quiet : away);
    },
    focus(now, on) {
      focused = on;
      if (end > now) end = on ? now + quiet : Math.min(end, now + away);
    },
    show(now, on) {
      hidden = !on;
      if (hidden) wake = end > now;
      else if (wake) end = now + (focused ? quiet : away);
    },
    wait(now) {
      return hidden ? 0 : Math.max(0, end - now);
    },
  };
}

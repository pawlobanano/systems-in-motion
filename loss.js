const MOMENT = 1500;
const LIMIT = 6500;
const AGAIN = 60000;

export function loss(show) {
  let state = "";
  let last = -Infinity;
  let final = false;
  let timer = 0;

  function set(next) {
    clearTimeout(timer);
    state = next;
    show(state);
  }

  function wait(hidden) {
    set("gone");
    if (hidden) return;
    timer = setTimeout(() => {
      set("late");
      timer = setTimeout(() => set("over"), LIMIT);
    }, MOMENT);
  }

  function end() {
    final = true;
    set("over");
  }

  return {
    get state() {
      return state;
    },
    lost(now, hidden) {
      if (final) return;
      if (now - last < AGAIN) return end();
      last = now;
      wait(hidden);
    },
    end,
    back() {
      if (!final) set("");
    },
    seen(hidden) {
      if (state && state !== "over") wait(hidden);
    },
  };
}

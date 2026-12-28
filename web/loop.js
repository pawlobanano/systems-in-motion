const LEAST = 10;

export const early = (gap, busy) => gap < LEAST && !busy;

export function loop(run) {
  let awake = false;
  let going = false;
  const set = (on) => {
    if (on === going) return;
    going = on;
    run(on);
  };
  return {
    sleep(on) {
      awake = !on;
      set(awake);
    },
    ask() {
      if (awake) set(true);
    },
    end(moving) {
      if (!moving) set(false);
    },
  };
}

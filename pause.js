export const press = ({ stands, ends }) => (ends ? { sign: "replay", name: "again" } : stands ? { sign: "play", name: "play" } : { sign: "pause", name: "pause" });

export function pause(calm) {
  let paused = false;
  let held = false;
  let gripped = false;
  const stands = () => paused || held;
  const still = ({ alt }) => calm() && Boolean(alt);

  return {
    stands,
    stops: () => stands() || gripped,
    held: () => held,
    paused: () => paused,
    gripped: () => gripped,
    rests: (step) => paused || still(step),
    hold: (step) => (held = still(step)),
    stand: () => !paused && (held = true),
    grip: (on) => (gripped = on),
    play: () => (paused = held = false),
    toggle() {
      paused = !stands();
      held = false;
      return paused;
    },
  };
}

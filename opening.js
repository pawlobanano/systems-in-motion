import { ARRIVES, FROM, STOP, tale } from "./tale.js";

export function opening({ run, stop, slow, level, glide, fade, melt, gripped, calm, changed }) {
  let story = null;
  let phase = "plays";
  let first = 0;
  let slows = false;

  return {
    first: () => first,
    phase: () => phase,
    over: () => Boolean(story) && run.stands() && story.over(run.now().t),
    begin(still, name) {
      const opens = name === "start";
      story = name ? (opens ? tale({ still }) : tale({ still, stop: ARRIVES, leads: false })) : null;
      phase = story?.phase() ?? "plays";
      first = opens ? FROM : 0;
      slows = false;
    },
    open() {
      if (story) run.seek(story.from());
      return Boolean(story);
    },
    tick(dt) {
      if (!story) return false;
      const { t } = run.now();
      const next = story.step({ t, dt, stands: run.stands(), gripped: gripped() || calm() });
      if (next.pace) slow(next.pace);
      if (next.pace < 1 && !slows) level();
      slows = next.pace < 1;
      if (next.stop) stop();
      if (next.again) melt(() => run.seek(FROM));
      if (next.fades) fade(() => run.seek(STOP));
      const moves = (next.to ?? null) !== null;
      if (moves) glide(next.to);
      if (phase !== story.phase()) {
        phase = story.phase();
        changed();
      }
      return Boolean(next.stop || next.waits || moves);
    },
  };
}

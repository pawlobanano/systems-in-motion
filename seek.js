import { beside, bounds, ended, passed, settled } from "./events.js";
import { fling } from "./roll.js";
import { ruler } from "./ruler.js";
import { spring } from "./spring.js";
import { swipe } from "./swipe.js";

const FOLLOW = 0.15;
const SWEEP = 0.12;
const GLIDE = 0.6;
const RETURN = 0.45;
const REST = 0.004;
const SOON = 0.05;
const FAST = 1;
const READ = 1 / 3;

export function seek({ run, hold, stand, stop, calm, melt, clear, cue, follow = () => {}, control }) {
  const handle = spring(0, { rest: REST });
  const scene = spring(0, { rest: REST });
  let loop = null;
  let goal = null;
  let drive = null;
  let pace = FOLLOW;
  let gripped = false;
  let old = 0;
  let opened = false;
  let opens = false;
  let skips = 0;
  let said = null;
  let read = Infinity;
  let drawn = false;
  let returns = null;
  let alone = false;

  const inside = (at) => {
    const [first, last] = bounds(loop);
    return Math.min(last, Math.max(first, at));
  };
  const speed = () => drive?.speed() ?? 0;
  const fast = () => Math.abs(speed()) > FAST;
  const goesOn = () => !gripped && !drive && !run.stands() && [handle, scene].every((part) => Math.abs(part.value() - goal) < SOON);

  const place = () => goal ?? run.now().t;

  function aim(next) {
    if (goal === null) for (const part of [handle, scene]) part.set(place());
    goal = inside(next);
    opens = false;
    returns = null;
    hold(true);
  }

  function put(next) {
    aim(next);
    pace = FOLLOW;
    handle.set(goal);
  }

  function glide(next, response = GLIDE) {
    drive = null;
    aim(next);
    pace = response;
    handle.to(goal, { response: pace });
    if (calm()) handle.set(goal);
  }

  function freeze() {
    clear();
    stand();
  }

  function step(way) {
    if (!loop) return;
    freeze();
    glide(beside(loop.events, loop.length, place(), way));
    return goal;
  }

  function to(t) {
    if (!loop) return;
    freeze();
    glide(t);
  }

  function leave() {
    goal = returns = null;
    drive = null;
    gripped = false;
    hold(false);
  }

  function tell(at) {
    const event = passed(loop.events, at);
    if (said && fast() && read < READ && (said.harm || !event.harm)) return said;
    if (event !== said) read = 0;
    return (said = event);
  }

  function view(time, place) {
    const event = tell(time);
    return { time, place, event, count: loop.events.indexOf(event) + 1, name: run.name(event), gripped, fast: fast(), rolls: Boolean(drive || returns), stands: run.stands() || Boolean(returns?.open), ends: ended(time, loop.length), speed: run.speed() };
  }

  function paint() {
    const at = place();
    const now = view(at, goal === null ? at : inside(handle.value()));
    const shown = goal === null ? at : inside((returns ? handle : scene).value());
    alone &&= now.ends;
    drawn = run.open(now.stands, alone);
    run.turn(shown / loop.length);
    cue(loop, now);
    draw(loop, now);
    return now;
  }

  function advance(dt) {
    if (!drive) return false;
    goal = drive.step(Math.max(0, dt - skips), goal);
    skips = 0;
    handle.set(goal);
    const moves = drive.moves();
    if (!moves) drive = null;
    return moves;
  }

  function takes() {
    if (goal !== null) put(handle.value());
  }

  const draw = control({
    grip() {
      if (gripped) return false;
      clear();
      if (!run.stands()) stand();
      old = place();
      opened = goal === null ? Boolean(run.now().opens) : opens;
      drive = null;
      gripped = true;
      hold(true);
      takes();
      return true;
    },
    slide(next) {
      if (gripped) put(next);
    },
    pull(next, tight) {
      if (!gripped) return;
      const from = place();
      aim(next);
      pace = SWEEP;
      if (tight) for (const part of [handle, scene]) part.shift(goal - from);
      else handle.to(goal, { response: pace });
    },
    name: (i) => run.name(loop.events[i]),
    tap(next) {
      if (!loop) return;
      aim(next);
      glide(settled(loop.events, goal));
    },
    back() {
      if (!loop) return;
      glide(old);
      opens = opened;
      gripped = false;
    },
    scroll(by, dt, glides) {
      if (gripped || !run.stands() || (glides && !drive?.push)) return;
      if (!drive?.push) {
        takes();
        drive = swipe(loop);
      }
      drive.push(by, dt, glides);
      put(goal === null ? place() : handle.value());
    },
    drop(finger = 0, fresh = 0) {
      if (!loop) return;
      gripped = false;
      drive = fling(place(), finger, loop);
      if (drive) {
        skips = fresh / 1000;
        put(place());
      }
      if (goal === null) hold(false);
    },
    step,
    speed: run.pace,
  });

  return {
    step,
    to,
    place,
    gripped: () => gripped || Boolean(drive),
    ended: () => Boolean(loop) && ended(place(), loop.length),
    again() {
      if (!loop) return false;
      const from = goal === null ? place() : handle.value();
      gripped = false;
      goal = null;
      if (calm()) run.seek(0);
      else melt(() => run.seek(0));
      glide(0, RETURN);
      returns = { open: drawn };
      if (calm()) return true;
      handle.set(from);
      handle.to(0, { response: RETURN });
      return true;
    },
    show() {
      const found = run.loop();
      loop = found && { ...found, track: ruler(found) };
      said = null;
      if (!loop) {
        cue(null);
        run.open(false);
        return false;
      }
      draw(loop, null);
      paint();
      return true;
    },
    leave() {
      clear();
      if (goal !== null || gripped) leave();
    },
    tick(dt) {
      if (!loop) return false;
      read += dt;
      if ((drive || gripped) && !run.stands()) leave();
      const rolls = advance(dt);
      const glides = goal !== null && handle.step(dt);
      if (goal !== null) scene.to(goal, { response: pace });
      if (goal !== null && calm()) scene.set(handle.value());
      const moving = [rolls, glides, goal !== null && scene.step(dt)].some(Boolean);
      if (goal !== null) run.seek(inside(scene.value()));
      if (goal !== null && (!moving || goesOn())) {
        if (opens) run.seek(goal, true);
        goal = returns = null;
        if (!gripped) hold(false);
      }
      if (goal === null && run.now().ends && !run.stands()) {
        stop();
        alone = true;
      }
      follow(paint());
      return moving;
    },
  };
}

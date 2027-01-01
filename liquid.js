import { INNER, OUTER, SEAM, RIM, angleOf } from "./aim.js";
import { COUNT, plates } from "./plates.js";
import { spring } from "./spring.js";

const QUICK = { response: 0.1 };
const WORDS = { response: 0.12 };
const SHIFT = { response: 0.12 };
const LEAVE = { response: 0.16 };
const GLOW = { response: 0.2 };
const JOIN = { response: 0.22 };
const LENGTH = { rest: 0.05 };
const GONE = { calm: { response: 0.08 }, none: { response: 0.14 }, other: { response: 0.12 }, picked: { response: 0.3 } };
const COVER = [118, 24];

const unit = (value) => Math.min(Math.max(value, 0), 1);

function flash(part, peak, { response }) {
  part.kick((Math.max(peak - part.value(), 0) * Math.E * 2 * Math.PI) / response);
}

export function liquid(force) {
  const state = { shift: {}, pointer: {}, press: {}, pieces: Array.from({ length: COUNT }, () => ({})) };
  const body = { x: spring(0, LENGTH), y: spring(0, LENGTH), drop: spring(), flow: spring(), part: spring(), melt: spring(), lens: spring(), words: spring(), reach: spring() };
  const lamp = { x: spring(0, LENGTH), y: spring(0, LENGTH), shine: spring(), glow: spring(0, GLOW), join: spring(0, JOIN) };
  const pieces = state.pieces.map(() => ({ life: spring(), lift: spring(), tint: spring(), light: spring(0, GLOW) }));
  const springs = [body, lamp, ...pieces].flatMap((group) => Object.values(group));
  let shape = { n: 0, deep: -1 };
  let hand = 0;
  let calm = false;
  let aimed = -1;
  let closing = true;

  const go = (part, target, tuning) => (calm ? part.set(target) : part.to(target, tuning));

  function lower({ lift, tint }) {
    go(lift, 0, force.down);
    tint.to(0, LEAVE);
  }

  function write() {
    const { n, deep } = shape;
    const out = deep < 0 ? 0 : unit(pieces[n].life.value());
    const reach = calm ? Math.ceil(out) : body.reach.value();
    Object.assign(state, { drop: body.drop.value(), flow: body.flow.value(), part: body.part.value(), melt: Math.max(body.melt.value(), 0), reach });
    Object.assign(state, { lens: body.lens.value() * force.lens, blur: force.blur, edge: force.edge, milk: force.milk, neck: force.neck * unit(2.5 * (1 - reach)) * unit(12 * reach) });
    Object.assign(state.shift, { x: body.x.value(), y: body.y.value() });
    Object.assign(state.pointer, { x: lamp.x.value(), y: lamp.y.value(), shine: lamp.shine.value() });
    const glow = Math.max(lamp.glow.value(), 0);
    const [near, far] = hand ? [72, 130] : [48, 110];
    Object.assign(state.press, { glow, radius: near + (far - near) * unit(glow), melt: Math.max(lamp.join.value(), 0) });
    pieces.forEach(({ life, lift, tint, light }, i) => {
      Object.assign(state.pieces[i], { life: unit(life.value()), size: lift.value() * force.size[hand], lift: lift.value(), tint: unit(tint.value()), light: Math.max(light.value(), 0) });
    });
    const shown = unit(body.words.value());
    const [from, over] = COVER;
    state.words = {
      all: shown * unit((plates(state, n, deep)[0].outer - from) / over),
      segment: unit((reach - 0.6) / 0.3) * out,
      more: 1 - unit(reach / 0.3) * (closing ? 1 : out),
    };
  }

  return {
    state,
    open({ n, deep, touch = false, still = false, gentle = false, lit = false }, from = { x: 0, y: 0 }, moved = null) {
      shape = { n, deep };
      hand = Number(touch);
      calm = gentle || still;
      closing = false;
      aimed = -1;
      if (moved) {
        body.x.set(body.x.value() + moved.x);
        body.y.set(body.y.value() + moved.y);
        pieces.forEach(lower);
        go(body.reach, 0, force.back);
      } else {
        for (const part of springs) part.set(0);
        body.x.set(from.x);
        body.y.set(from.y);
        body.drop.set(force.drop.size);
        body.melt.set(force.drop.melt);
        body.lens.set(force.drop.lens);
      }
      lamp.x.set(from.x);
      lamp.y.set(from.y);
      go(body.x, 0, SHIFT);
      go(body.y, 0, SHIFT);
      for (const part of [body.drop, body.flow]) go(part, 1, force.grow);
      go(body.part, 1, force.part);
      go(body.melt, 0, force.settle);
      go(body.lens, 1, force.settle);
      body.words.to(1, calm ? QUICK : WORDS);
      pieces.forEach(({ life }, i) => life.to(Number(!calm || i !== n || deep < 0), QUICK));
      if (lit && !calm) flash(lamp.glow, force.press[hand], GLOW);
      calm = gentle;
      write();
    },
    aim(i, x, y) {
      const { n, deep } = shape;
      const out = deep >= 0 && (i === deep || i === n);
      if (i !== aimed) {
        pieces.forEach(lower);
        if (i >= 0) {
          go(pieces[i].lift, 1, force.up);
          pieces[i].tint.to(1, QUICK);
        }
        if (!calm && i >= 0 && aimed >= 0) flash(lamp.join, force.join[hand], JOIN);
        if (calm && deep >= 0) pieces[n].life.to(Number(out), QUICK);
        else go(body.reach, Number(out), out ? force.out : force.back);
      }
      aimed = i;
      const ray = angleOf(i === n ? deep : i, n);
      const middle = i === n ? (OUTER + SEAM + RIM) / 2 : (INNER + OUTER) / 2;
      const spot = calm && i >= 0 ? { x: middle * Math.cos(ray), y: middle * Math.sin(ray) } : { x, y };
      go(lamp.x, spot.x, force.follow);
      go(lamp.y, spot.y, force.follow);
      lamp.shine.to(i < 0 || calm ? 0 : force.shine, QUICK);
      lamp.glow.to(i < 0 ? 0 : force.stay[hand], GLOW);
    },
    close(picked) {
      closing = true;
      body.words.to(0, GONE.calm);
      lamp.shine.to(0, QUICK);
      lamp.glow.to(0, GLOW);
      pieces.forEach(({ life }, i) => life.to(0, calm ? GONE.calm : picked < 0 ? GONE.none : i === picked ? GONE.picked : GONE.other));
      if (calm) return;
      body.melt.to(force.close.melt, WORDS);
      if (picked < 0) return body.flow.to(force.close.flow, WORDS);
      pieces[picked].lift.to(force.close.lift, force.up);
      flash(pieces[picked].light, force.flash[hand], GLOW);
    },
    step(dt) {
      let moving = false;
      for (const part of springs) moving = part.step(dt) || moving;
      write();
      return moving;
    },
    gone: () => closing && pieces.every(({ life }) => life.value() < 0.01),
  };
}

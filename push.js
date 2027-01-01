export const EDGE = 24;
const AHEAD = 0.15;
const FLICK = 300;
const ENOUGH = 0.4;
const MOVES = 120;
const ASIDE = 24;
const KEEPS = 16;

export const stretched = (over, room) => (Math.sign(over) * Math.abs(over) * room) / (Math.abs(over) * 1.8 + room);

export const free = (x, width) => x >= EDGE && x <= width - EDGE;

export function lands(offset, speed, stride) {
  if (Math.abs(speed) >= FLICK) return speed * offset > 0;
  return Math.abs(offset + speed * AHEAD) > stride * ENOUGH;
}

export function aside(from) {
  let mark = from;
  return (at) => {
    if (Math.abs(at.y - mark.y) > KEEPS) mark = at;
    return Math.abs(at.x - mark.x) >= ASIDE;
  };
}

export function rises(was, shown, speed, tall) {
  if (Math.abs(speed) >= FLICK) return speed > 0;
  const moved = shown + speed * AHEAD - was;
  return Math.abs(moved) > Math.min(MOVES, tall / 3) ? moved > 0 : was > tall / 2;
}

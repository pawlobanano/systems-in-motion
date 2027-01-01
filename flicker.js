const SLOW = 6;
const FAST = 10;
const MOST = 14;
const LAG = 0.2;
const LIGHT = 0.6;
const LEAST = 0.001;

const smooth = (k) => k * k * (3 - 2 * k);

export const softness = (speed) => smooth(Math.min(1, Math.max(0, (speed - SLOW) / (FAST - SLOW))));

export function flicker() {
  let last = 0;
  let speed = 0;
  return (dt, time) => {
    const span = Math.max(dt, LEAST);
    speed += (Math.min(MOST, Math.abs(time - last) / span) - speed) * (1 - Math.exp(-span / LAG));
    last = time;
    return (LIGHT * span) / softness(speed) ** 2;
  };
}

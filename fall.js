import { spring } from "./spring.js";

const FRAME = 1 / 60;
const LONGEST = 0.8;

export function fall(from, to, speed, response = 0.32) {
  const body = spring(from, { response, rest: 0.5 });
  body.kick(speed);
  body.to(to);
  const path = [0];
  for (let t = FRAME; t < LONGEST && body.step(FRAME); t += FRAME) path.push((body.value() - from) / (to - from));
  path.push(1);
  return { lasts: Math.round((path.length - 1) * FRAME * 1000), curve: `linear(${path.map((part) => Number(part.toFixed(4))).join(", ")})` };
}

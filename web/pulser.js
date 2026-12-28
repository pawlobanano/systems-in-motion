export const SNAP = [1, 0, 4];

export function pulser(material, rest) {
  let boost = 0;
  let swell = 0;
  let charge = 0;
  return {
    hit(amount) {
      charge = Math.max(charge, amount);
    },
    tick(dt, extra = 0, [gain, lag, decay] = SNAP) {
      charge *= Math.exp(-dt * decay);
      if (lag) {
        const follow = 1 - Math.exp(-dt / lag);
        swell += (charge - swell) * follow;
        boost += (swell - boost) * follow;
      } else swell = boost = charge;
      material.emissiveIntensity = rest + boost * gain + extra;
    },
  };
}

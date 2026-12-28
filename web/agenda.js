export const at = (t) => Math.round(t * 1e6) / 1e6;
export const within = (t, from, to = Infinity) => t >= from && t < to;
export const share = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));

export function agenda() {
  const moments = [];
  return {
    plan: (t, rank, run) => moments.push({ t: at(t), rank, run }),
    drain() {
      while (moments.length) {
        moments.sort((a, b) => a.t - b.t || a.rank - b.rank);
        const { t, run } = moments.shift();
        run(t);
      }
    },
  };
}

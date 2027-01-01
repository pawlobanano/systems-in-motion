const NEAR = 0.01;

export function nearest(framings, gap) {
  const crosses = (part, box) => part.left - gap < box.right && box.left < part.right + gap && part.top - gap < box.bottom && box.top < part.bottom + gap;
  return framings
    .filter(({ shown, avoid = [] }) => !avoid.some((box) => shown.some((part) => crosses(part, box))))
    .reduce((best, next) => (next.distance < best.distance - NEAR ? next : best));
}

const clamp = (value, low, high) => Math.min(Math.max(value, low), high);

export function crop(area, box, [wide, tall]) {
  const ratio = wide / box.width;
  const full = [(area.right - area.left) * ratio, (area.bottom - area.top) * ratio].map(Math.ceil);
  const seen = [Math.min(full[0], wide), Math.min(full[1], tall)];
  const fit = Math.min(seen[0] / full[0], seen[1] / full[1]);
  const left = clamp(Math.round((area.left - box.left) * ratio), 0, wide - seen[0]);
  const top = clamp(Math.round((area.top - box.top) * ratio), 0, tall - seen[1]);
  return {
    seen,
    size: full.map((side) => Math.floor(side * fit)),
    density: ratio * fit,
    corner: [left, tall - top - seen[1]],
    view: { left: box.left + left / ratio, top: box.top + top / ratio, width: seen[0] / ratio, height: seen[1] / ratio },
  };
}

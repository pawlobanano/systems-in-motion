const sum = (row, values) => row.reduce((total, share, i) => total + share * values[i], 0);
const CONES = [[0.4122214708, 0.5363325363, 0.0514459929], [0.2119034982, 0.6806995451, 0.1073969566], [0.0883024619, 0.2817188376, 0.6299787005]];
const OKLAB = [[0.2104542553, 0.793617785, -0.0040720468], [1.9779984951, -2.428592205, 0.4505937099], [0.0259040371, 0.7827717662, -0.808675766]];

const linear = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
const luminance = (hex) => sum([0.2126, 0.7152, 0.0722], linear(hex));
const oklab = (hex) => OKLAB.map((row) => sum(row, CONES.map((cone) => Math.cbrt(sum(cone, linear(hex))))));

export const hexes = (source) => [...source.matchAll(/(?:#|0x)([0-9a-f]{6})\b/g)].map(([, digits]) => `#${digits}`);
export const contrast = (a, b) => ((x, y) => (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05))(luminance(a), luminance(b));
export const apart = (a, b) => 100 * Math.hypot(...oklab(a).map((value, i) => value - oklab(b)[i]));

export function oklch(hex) {
  const [lightness, a, b] = oklab(hex);
  return { lightness, chroma: Math.hypot(a, b), hue: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}

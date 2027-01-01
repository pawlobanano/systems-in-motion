const ZOOMED = 0.01;
const SLOW = 0.02;
const REST = 0.3;
const KEEP = 0.93 ** 120;

const way = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const arc = (a, b) => Math.abs(way(a, b));

export const swing = ([side, tilt], [toSide, toTilt], share) => [side + way(toSide, side) * share, tilt + (toTilt - tilt) * share];

export const damping = (dt) => 1 - KEEP ** dt;

export function orbit() {
  let grip = null;
  let fit = 0;
  let side = 0;
  let tilt = 0;
  let rest = 0;
  const away = (distance, shift = 0) => Math.abs(distance - fit) >= ZOOMED || shift >= ZOOMED;
  return {
    start(azimuth, polar, slack) {
      if (grip) grip.held = true;
      else grip = { azimuth, polar, slack, held: true };
    },
    end(azimuth, polar) {
      if (grip) grip.held = false;
      return Boolean(grip) && Math.max(arc(azimuth, grip.azimuth), Math.abs(polar - grip.polar)) > grip.slack;
    },
    away,
    zoom: (distance) => (fit && away(distance) ? distance / fit : 0),
    framed(distance, azimuth, polar) {
      fit = distance;
      rest = REST;
      if (!grip) return;
      grip.azimuth = azimuth;
      grip.polar = polar;
    },
    loose(dt, distance, shown, shift) {
      if (away(distance, shift)) {
        rest = 0;
        return shown || !grip?.held;
      }
      rest += dt;
      return shown && rest < REST;
    },
    settle(dt, moved, gliding, azimuth, polar, distance, shift) {
      const step = arc(azimuth, side) + Math.abs(polar - tilt);
      side = azimuth;
      tilt = polar;
      if (!grip || grip.held || !dt) return false;
      if (gliding || (moved && step >= SLOW * dt)) return false;
      const from = grip;
      grip = null;
      return !away(distance, shift) && Math.hypot(arc(azimuth, from.azimuth), polar - from.polar) > from.slack;
    },
  };
}

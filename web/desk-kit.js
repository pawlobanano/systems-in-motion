import * as THREE from "three";
import { AWAITED, keep, theme } from "./kit.js";

export const TOP = 0.7;
export const FRONT = [1.25, 1.85];
export const SLOPE = Math.atan2(FRONT[1] - FRONT[0], TOP);
export const PAINTS = {
  dark: { pit: 0x030305, pad: 0x3a3d44, slot: 0x1a1c22, steel: 0xf3f5f9, edge: 0xbbbec5, grip: 0x62656c, kraft: 0xb98d55, copper: 0xc98763, trial: AWAITED, room: 0xffc46b },
  light: { pit: 0x24272d, pad: 0xc9ccd1, slot: 0x5f636a, steel: 0xffffff, edge: 0x494c53, grip: 0x494c53, kraft: 0xcf9f63, copper: 0xa15a3a, trial: AWAITED, room: 0xffd58f },
};

export const front = (y, out = 0) => [y + out * Math.sin(SLOPE), FRONT[1] + (y / TOP) * (FRONT[0] - FRONT[1]) + out * Math.cos(SLOPE)];
export const sloped = (geometry, x, y, out) => geometry.rotateX(-SLOPE).translate(x, ...front(y, out));
export const paint = (key, more) => keep(Object.assign(new THREE.MeshStandardMaterial({ roughness: 0.6, ...more }), { key }));
export const repaint = (...materials) => materials.forEach((material) => material.color.set(PAINTS[theme][material.key]));

export const plate = (emissiveIntensity) => new THREE.MeshStandardMaterial({ roughness: 0.5, emissive: 0xffffff, emissiveIntensity });

export const hang = (model, { front, side }) =>
  Object.assign(model, {
    hang({ turn, rung, alone }) {
      const [hold, ...spot] = turn ? front[Number(Boolean(rung))] : alone ? side.alone : side.rungs[Number(Boolean(rung))];
      model.top.set(...spot);
      model.tag.object.position.copy(model.top);
      model.tag.object.center.set(hold, turn ? Math.sign(rung) : alone ? 0 : 0.5);
    },
  });

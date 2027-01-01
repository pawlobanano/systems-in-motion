import * as THREE from "three";
import { keep } from "./kit.js";
import { BOX, paint } from "./signs.js";

const SIZE = 0.92;
const INK = "#1a1c22";
const PAPER = "#e8ebf1";
const canvas = document.createElement("canvas");
canvas.width = canvas.height = BOX;
paint(canvas.getContext("2d"), "hung", { tint: INK, edge: PAPER, glyph: PAPER });
const map = new THREE.CanvasTexture(canvas);
map.colorSpace = THREE.SRGBColorSpace;
const material = keep(new THREE.SpriteMaterial({ map, depthTest: false, fog: false, toneMapped: false }));

export function clock([aside, above]) {
  const sprite = new THREE.Sprite(material);
  sprite.position.y = above;
  sprite.center.x = 0.5 - aside / SIZE;
  sprite.scale.setScalar(SIZE);
  sprite.renderOrder = 9;
  sprite.visible = false;
  return sprite;
}

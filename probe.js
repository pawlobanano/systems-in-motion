import * as THREE from "three";
import { COLORS } from "./kit.js";
import { BOX, paint } from "./signs.js";

const WIDTH = 0.52;
const GROW = 1.9;
const ORDER = 5;
const TINTS = { dark: COLORS.ping, light: 0x006a28 };

export class Probe {
  constructor() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = BOX;
    paint(canvas.getContext("2d"), "ping", { tint: "#ffffff" });
    this.map = new THREE.CanvasTexture(canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    this.material = this.look();
    this.width = WIDTH;
    this.grow = GROW;
  }

  look() {
    return new THREE.SpriteMaterial({ map: this.map, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  }

  setTheme(theme) {
    this.material.color.set(TINTS[theme] ?? TINTS.dark);
  }

  head() {
    const sprite = new THREE.Sprite(this.material);
    sprite.renderOrder = ORDER;
    sprite.scale.setScalar(WIDTH);
    return sprite;
  }

  echo() {
    const material = this.look();
    material.color.copy(this.material.color);
    const sprite = new THREE.Sprite(material);
    sprite.renderOrder = ORDER;
    return sprite;
  }
}

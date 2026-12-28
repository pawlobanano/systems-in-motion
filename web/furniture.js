import * as THREE from "three";
import { outline } from "./kit.js";

const SLIDE = 0.6;

export function furniture(model) {
  const parts = [];
  const outlines = new Map();

  return {
    add(node, hidden) {
      const home = node.position.clone();
      const part = { node, home, hidden: home.clone().add(new THREE.Vector3(...hidden)), from: null, to: null, on: false, t: 1 };
      node.position.copy(part.hidden);
      node.visible = false;
      parts.push(part);
      return part;
    },
    arrange(chosen) {
      const first = !model.outline;
      const before = parts.map(({ node }) => ({ at: node.position.clone(), visible: node.visible }));
      const moves = parts.map((part) => {
        const on = chosen.includes(part);
        const to = (on ? part.home : part.hidden).clone();
        const turn = part.on && !on ? 0 : part.on && !to.equals(part.to) ? 1 : on && !part.on ? 2 : null;
        part.node.position.copy(to);
        part.node.visible = on;
        return { on, to, turn };
      });
      const key = moves.map(({ on, to }) => (on ? to.x : "")).join("|");
      if (!outlines.has(key)) outlines.set(key, outline(model.shell));
      model.outline = outlines.get(key);
      parts.forEach((part, i) => {
        const { on, to, turn } = moves[i];
        Object.assign(part, { on, to });
        if (first) return;
        part.node.position.copy(before[i].at);
        part.node.visible = before[i].visible || on;
        if (turn === null) return;
        part.from = before[i].at;
        part.t = -new Set(moves.map((move) => move.turn).filter((other) => other !== null && other < turn)).size;
      });
    },
    settled: () => parts.every(({ t }) => t >= 1),
    tick(dt) {
      let moving = false;
      for (const part of parts) {
        if (part.t >= 1) continue;
        part.t = Math.min(1, part.t + dt / SLIDE);
        part.node.position.lerpVectors(part.from, part.to, THREE.MathUtils.smoothstep(part.t, 0, 1));
        part.node.visible = part.on || part.t < 1;
        moving = true;
      }
      return moving;
    },
  };
}

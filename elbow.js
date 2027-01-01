import * as THREE from "three";

const ROUND = 0.9;

export class Elbow extends THREE.Curve {
  constructor() {
    super();
    Object.assign(this, { v0: new THREE.Vector3(), v1: new THREE.Vector3(), v2: new THREE.Vector3() });
  }

  getPoint(t, target = new THREE.Vector3()) {
    const { v0, v1, v2 } = this;
    const [first, second] = [v0.distanceTo(v1), v1.distanceTo(v2)];
    const round = Math.min(ROUND, first, second);
    const along = t * (first + second) - first;
    if (along >= round) return target.lerpVectors(v1, v2, second && along / second);
    if (along <= -round) return target.lerpVectors(v1, v0, -along / first);
    const [from, to] = [(1 - along / round) / 2, (1 + along / round) / 2].map((k) => k ** 2 * round);
    return target.copy(v1).addScaledVector(v0, from / first).addScaledVector(v1, -from / first - to / second).addScaledVector(v2, to / second);
  }
}

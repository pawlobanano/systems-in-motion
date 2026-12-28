import assert from "node:assert/strict";
import { test } from "node:test";
import "./three.mjs";

const THREE = await import("three");
const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
const { pinch } = await import("../web/pinch.js");

const [WIDE, TALL] = [400, 800];

function scene() {
  const heard = [];
  const listen = { addEventListener: (type, handler, capture) => heard.push({ type, handler, capture: Boolean(capture) }), removeEventListener() {} };
  const node = { ...listen, style: {}, clientWidth: WIDE, clientHeight: TALL, setPointerCapture() {}, releasePointerCapture() {}, getRootNode: () => listen, getBoundingClientRect: () => ({ left: 0, top: 0, width: WIDE, height: TALL }) };
  node.ownerDocument = node;
  const camera = new THREE.PerspectiveCamera(26, WIDE / TALL, 0.5, 400);
  camera.position.set(20, 18, 20);
  const controls = new OrbitControls(camera, node);
  Object.assign(controls, { enableDamping: true, minDistance: 10, maxDistance: 90, zoomSpeed: 1 });
  const hand = pinch(controls);
  hand.limit(new THREE.Vector3(), 5);
  controls.update();
  const fire = (type, id, [x, y], fields) => {
    const event = { pointerId: id, pointerType: "touch", isPrimary: id === 1, button: 0, buttons: 1, clientX: x, clientY: y, pageX: x, pageY: y, preventDefault() {}, ...fields };
    for (const capture of [true, false]) for (const entry of [...heard]) if (entry.type === type && entry.capture === capture) entry.handler(event);
    controls.dampingFactor = hand.damping(0.1);
    controls.update();
    camera.updateMatrixWorld();
  };
  const seen = (point) => {
    const { x, y } = point.clone().project(camera);
    return [((x + 1) / 2) * WIDE, ((1 - y) / 2) * TALL];
  };
  const under = ([x, y]) => {
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((x / WIDE) * 2 - 1, 1 - (y / TALL) * 2), camera);
    const facing = controls.target.clone().sub(camera.position).normalize();
    return ray.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(facing, controls.target), new THREE.Vector3());
  };
  return { camera, controls, fire, node, seen, under };
}

const near = (from, to, by) => assert.ok(Math.hypot(from[0] - to[0], from[1] - to[1]) < by, `${from} ${to}`);

test("a pinch and a move of two fingers keep the point between them", () => {
  const { fire, seen, under, controls } = scene();
  const point = under([240, 440]);
  const before = controls.getDistance();
  fire("pointerdown", 1, [200, 440]);
  fire("pointerdown", 2, [280, 440]);
  for (let i = 1; i <= 10; i++) {
    fire("pointermove", 1, [200 - 2 * i, 440 + i]);
    fire("pointermove", 2, [280 + 4 * i, 440 + i]);
  }
  assert.ok(controls.getDistance() < before);
  near(seen(point), [250, 450], 2);
});

test("two fingers cannot carry the view out of the limit", () => {
  const { fire, controls } = scene();
  fire("pointerdown", 1, [100, 400]);
  fire("pointerdown", 2, [180, 400]);
  for (let i = 1; i <= 40; i++) {
    fire("pointermove", 1, [100 + 40 * i, 400]);
    fire("pointermove", 2, [180 + 40 * i, 400]);
  }
  assert.ok(controls.target.length() <= 5.001);
});

test("one finger and a mouse only turn", () => {
  for (const pointerType of ["touch", "mouse"]) {
    const { fire, controls } = scene();
    const from = controls.getAzimuthalAngle();
    fire("pointerdown", 1, [200, 400], { pointerType, shiftKey: pointerType === "mouse" });
    fire("pointermove", 1, [260, 400], { pointerType });
    assert.equal(controls.target.length(), 0, pointerType);
    if (pointerType === "touch") assert.notEqual(controls.getAzimuthalAngle(), from);
  }
});

test("a second finger stops the turn of the first", () => {
  const { fire, controls } = scene();
  fire("pointerdown", 1, [200, 400]);
  fire("pointermove", 1, [260, 400]);
  const at = controls.getAzimuthalAngle();
  fire("pointerdown", 2, [300, 400]);
  assert.ok(Math.abs(controls.getAzimuthalAngle() - at) < 1e-9);
});

test("a finger that moves while the scene is hidden keeps the camera, and the turn goes on after it", () => {
  const { camera, controls, fire, node } = scene();
  fire("pointerdown", 1, [200, 400]);
  node.clientHeight = 0;
  fire("pointermove", 1, [210, 400]);
  node.clientHeight = TALL;
  assert.ok(camera.position.toArray().every(Number.isFinite));
  const at = controls.getAzimuthalAngle();
  fire("pointermove", 1, [260, 400]);
  assert.notEqual(controls.getAzimuthalAngle(), at);
});

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import "./three.mjs";

const THREE = await import("three");
const { OrbitControls } = await import("three/addons/controls/OrbitControls.js");
const { pinch } = await import("../web/pinch.js");

const [WIDE, TALL] = [400, 800];

function scene({ gliding = () => false, focus = null } = {}) {
  const heard = [];
  const listen = { addEventListener: (type, handler, capture) => heard.push({ type, handler, capture: Boolean(capture) }), removeEventListener() {} };
  const node = { ...listen, style: {}, clientWidth: WIDE, clientHeight: TALL, setPointerCapture() {}, releasePointerCapture() {}, getRootNode: () => listen, getBoundingClientRect: () => ({ left: 0, top: 0, width: WIDE, height: TALL }) };
  node.ownerDocument = node;
  node.activeElement = focus;
  const camera = new THREE.PerspectiveCamera(26, WIDE / TALL, 0.5, 400);
  camera.position.set(20, 18, 20);
  const controls = new OrbitControls(camera, node);
  Object.assign(controls, { enableDamping: true, minDistance: 10, maxDistance: 90, zoomSpeed: 1 });
  const hand = pinch(controls, gliding);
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
  return { camera, controls, fire, hand, node, seen, under };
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

test("one finger and a plain drag of a mouse only turn", () => {
  for (const pointerType of ["touch", "mouse"]) {
    const { fire, controls } = scene();
    const from = controls.getAzimuthalAngle();
    fire("pointerdown", 1, [200, 400], { pointerType });
    fire("pointermove", 1, [260, 400], { pointerType });
    assert.equal(controls.target.length(), 0, pointerType);
    assert.notEqual(controls.getAzimuthalAngle(), from, pointerType);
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

const WHEEL = { pointerType: "mouse", button: 1, buttons: 4 };
const SHIFT = { pointerType: "mouse", shiftKey: true };
const SLIDES = { "the pressed wheel": WHEEL, "a drag with Shift": SHIFT, "the pressed wheel with Shift": { ...WHEEL, shiftKey: true }, "the pressed wheel with Ctrl": { ...WHEEL, ctrlKey: true }, "the pressed wheel with Command": { ...WHEEL, metaKey: true } };

for (const [name, hand] of Object.entries(SLIDES)) {
  test(`${name} moves the scene over its floor, and the floor stays under the pointer`, () => {
    const { camera, controls, fire, seen } = scene();
    const from = [controls.getAzimuthalAngle(), controls.getPolarAngle(), controls.getDistance()];
    fire("pointerdown", 1, [150, 510], hand);
    fire("pointermove", 1, [150, 500], hand);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2((150 / WIDE) * 2 - 1, 1 - (500 / TALL) * 2), camera);
    const spot = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
    for (let i = 1; i <= 10; i++) fire("pointermove", 1, [150 + 4 * i, 500 - 5 * i], hand);
    near(seen(spot), [190, 450], 0.01);
    assert.ok(Math.abs(controls.target.y) < 1e-9);
    assert.ok(Math.hypot(controls.target.x, controls.target.z) > 0.5);
    near([controls.getAzimuthalAngle(), controls.getPolarAngle(), controls.getDistance()], from, 1e-6);
    const to = controls.target.clone();
    fire("pointerup", 1, [190, 450], { ...hand, buttons: 0 });
    for (let i = 0; i < 20; i++) controls.update();
    assert.ok(controls.target.distanceTo(to) < 1e-6);
  });

  test(`${name} cannot carry the view out of the limit`, () => {
    const { controls, fire } = scene();
    fire("pointerdown", 1, [200, 400], hand);
    for (let i = 1; i <= 40; i++) fire("pointermove", 1, [200 + 40 * i, 400 + 30 * i], hand);
    assert.ok(controls.target.length() <= 5.001);
  });

  test(`${name} ends a turn that still runs out`, () => {
    const { controls, fire } = scene();
    const drag = { pointerType: "mouse" };
    fire("pointerdown", 1, [200, 400], drag);
    fire("pointermove", 1, [290, 400], drag);
    fire("pointerup", 1, [290, 400], { ...drag, buttons: 0 });
    const at = controls.getAzimuthalAngle();
    fire("pointerdown", 1, [200, 400], hand);
    fire("pointermove", 1, [210, 400], hand);
    assert.ok(Math.abs(controls.getAzimuthalAngle() - at) < 1e-9);
  });
}

for (const [name, hand] of Object.entries(SLIDES)) {
  test(`${name} takes the scene with no jump after a glide of the camera`, () => {
    for (const early of [true, false]) {
      let glides = early;
      const { controls, fire, hand: held } = scene({ gliding: () => glides });
      fire("pointerdown", 1, [200, 400], hand);
      fire("pointermove", 1, [220, 400], hand);
      glides = true;
      held.free();
      controls.target.x += 3;
      controls.object.position.x += 3;
      controls.update();
      fire("pointermove", 1, [240, 400], hand);
      const landed = controls.target.clone();
      glides = false;
      held.limit(landed, 5);
      fire("pointermove", 1, [242, 400], hand);
      assert.ok(controls.target.distanceTo(landed) < 1e-9, `${early}`);
      fire("pointermove", 1, [262, 400], hand);
      assert.ok(controls.target.distanceTo(landed) > 0.2, `${early}`);
    }
  });
}

test("a drag over the horizon of the floor leaves the scene at its place", () => {
  const { camera, controls, fire } = scene();
  camera.position.setFromSphericalCoords(33, 1.2, Math.PI / 4);
  controls.update();
  fire("pointerdown", 1, [200, 400], WHEEL);
  fire("pointermove", 1, [200, 300], WHEEL);
  const at = controls.target.clone();
  assert.ok(at.length() > 0.5);
  fire("pointermove", 1, [200, -900], WHEEL);
  assert.ok(controls.target.distanceTo(at) < 1e-9);
});

test("a click with Shift that trembles does not move the scene", () => {
  const { controls, fire } = scene();
  fire("pointerdown", 1, [200, 400], SHIFT);
  for (const at of [[202, 401], [204, 403], [203, 404]]) fire("pointermove", 1, at, SHIFT);
  fire("pointerup", 1, [203, 404], { ...SHIFT, buttons: 0 });
  assert.equal(controls.target.length(), 0);
});

test("the first 5 px of a drag with Shift move nothing, the rest counts also in one quick step, and the drag goes on after the key is up", () => {
  const { controls, fire } = scene();
  const quick = scene();
  fire("pointerdown", 1, [200, 400], SHIFT);
  fire("pointermove", 1, [205, 400], SHIFT);
  assert.equal(controls.target.length(), 0);
  for (let x = 206; x <= 260; x++) fire("pointermove", 1, [x, 400], SHIFT);
  quick.fire("pointerdown", 1, [200, 400], SHIFT);
  quick.fire("pointermove", 1, [260, 400], SHIFT);
  assert.ok(controls.target.length() > 0.5);
  assert.ok(controls.target.distanceTo(quick.controls.target) < 1e-6);
  const at = controls.getAzimuthalAngle();
  const far = controls.target.length();
  fire("pointermove", 1, [280, 400], { ...SHIFT, shiftKey: false });
  assert.ok(controls.target.length() > far);
  assert.ok(Math.abs(controls.getAzimuthalAngle() - at) < 1e-9);
});

test("a press that moves the scene selects no text and scrolls no page, and a plain press keeps its default", () => {
  const { fire } = scene();
  const stopped = (fields) => {
    let count = 0;
    fire("mousedown", 1, [200, 400], { ...fields, preventDefault: () => count++ });
    return count;
  };
  assert.deepEqual([WHEEL, SHIFT, { pointerType: "mouse" }].map(stopped), [1, 1, 0]);
});

test("a press that moves the scene takes the focus from a slider, as a plain press does", () => {
  for (const hand of [WHEEL, SHIFT]) {
    let blurs = 0;
    const { fire } = scene({ focus: { blur: () => blurs++ } });
    fire("mousedown", 1, [200, 400], hand);
    assert.equal(blurs, 1);
  }
});

test("the world tells the hand when the camera glides, and the closed hand of the cursor opens at the end", () => {
  const world = readFileSync(new URL("../web/world.js", import.meta.url), "utf8");
  const after = (type) => world.split(`addEventListener("${type}"`)[1].split("});")[0];
  assert.ok(world.includes("pinch(this.controls, () => Boolean(this.move))"));
  assert.ok(after("start").includes('classList.add("held")'));
  assert.ok(after("end").includes('classList.remove("held")'));
});

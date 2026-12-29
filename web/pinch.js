import { JITTER, WHEEL, slides } from "./tap.js";

const [TURN, MOVE] = [0, 2];
const PINCH = 5;
const LEFT = 0;

export function pinch(controls, gliding) {
  const { domElement, object: camera } = controls;
  const seen = () => (controls.enabled = domElement.clientHeight > 0);
  let grip = null;
  let press = null;

  function floor({ clientX, clientY }) {
    const { left, top, width, height } = domElement.getBoundingClientRect();
    camera.updateMatrixWorld();
    const ray = controls.target.clone().set(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2, 0.5);
    ray.unproject(camera).sub(camera.position);
    return ray.y < 0 ? ray.multiplyScalar(-camera.position.y / ray.y).add(camera.position) : null;
  }

  function grasp(event) {
    grip = gliding() ? null : floor(event);
  }

  function starts({ clientX, clientY }) {
    const [x, y] = [clientX - press.clientX, clientY - press.clientY];
    const share = JITTER / Math.hypot(x, y);
    if (share >= 1) return false;
    grasp({ clientX: press.clientX + x * share, clientY: press.clientY + y * share });
    press = null;
    return true;
  }

  controls._handleMouseDownPan = (event) => {
    press = event.button === LEFT ? event : null;
    grasp(event);
  };
  controls._handleMouseMovePan = (event) => {
    if (press && !starts(event)) return;
    if (!grip) return grasp(event);
    const under = floor(event);
    if (!under) return;
    controls._panOffset.copy(grip).sub(under);
    controls.dampingFactor = 1;
    controls.update();
  };
  domElement.addEventListener("pointermove", seen, true);
  domElement.addEventListener(
    "pointerdown",
    (event) => {
      seen();
      const { pointerType, isPrimary, shiftKey, ctrlKey, metaKey } = event;
      const touch = pointerType === "touch";
      const slide = slides(event);
      controls.mouseButtons.MIDDLE = shiftKey || ctrlKey || metaKey ? TURN : MOVE;
      controls.enablePan = touch || slide;
      controls.zoomToCursor = touch;
      if (!isPrimary || slide) controls._sphericalDelta.set(0, 0, 0);
    },
    true,
  );
  domElement.addEventListener("mousedown", (event) => {
    if (event.button !== WHEEL && !event.shiftKey) return;
    event.preventDefault();
    domElement.ownerDocument.activeElement?.blur();
  });
  return {
    damping: (usual) => (controls.state === PINCH ? 1 : usual),
    free() {
      controls.maxTargetRadius = Infinity;
      grip = null;
    },
    limit(centre, radius) {
      controls.cursor.copy(centre);
      controls.maxTargetRadius = radius;
    },
  };
}

const PINCH = 5;

export function pinch(controls) {
  const { domElement } = controls;
  const seen = () => (controls.enabled = domElement.clientHeight > 0);
  domElement.addEventListener("pointermove", seen, true);
  domElement.addEventListener(
    "pointerdown",
    ({ pointerType, isPrimary }) => {
      seen();
      const touch = pointerType === "touch";
      controls.enablePan = touch;
      controls.zoomToCursor = touch;
      if (!isPrimary) controls._sphericalDelta.set(0, 0, 0);
    },
    true,
  );
  return {
    damping: (usual) => (controls.state === PINCH ? 1 : usual),
    free: () => (controls.maxTargetRadius = Infinity),
    limit(centre, radius) {
      controls.cursor.copy(centre);
      controls.maxTargetRadius = radius;
    },
  };
}

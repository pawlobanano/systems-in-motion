const STILL = 1e-3;

const sight = ({ camera, split }) => [...camera.matrixWorldInverse.elements, ...camera.projectionMatrix.elements, split.cut ?? 0];

export function sighted(world, act) {
  const from = sight(world);
  const look = () => sight(world).some((at, i) => Math.abs(at - from[i]) > STILL) && act();
  world.after.add(look);
  return () => world.after.delete(look);
}

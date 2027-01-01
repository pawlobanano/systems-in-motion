export const SLOP = 10;
export const JITTER = 5;
export const WHEEL = 1;
const QUICK = 500;
const AGAIN = 300;
const NEAR = 30;

export const slides = ({ button, shiftKey, pointerType }) => pointerType !== "touch" && (button === WHEEL || (button === 0 && shiftKey));

export function tap(target, accept, done, held) {
  const fingers = new Map();
  let spoiled = false;
  let last = null;
  let timer = 0;
  const far = (finger, event) => Math.hypot(event.clientX - finger.x, event.clientY - finger.y) > SLOP;
  const follows = (event) => last && event.timeStamp - last.t < AGAIN && Math.hypot(event.clientX - last.x, event.clientY - last.y) < NEAR;
  const spoil = () => {
    spoiled = true;
    clearTimeout(timer);
  };
  const hold = (id) => {
    const finger = fingers.get(id);
    fingers.delete(id);
    held(finger.at);
  };

  addEventListener("pointerdown", () => fingers.size && spoil(), true);
  target.addEventListener("pointerdown", (event) => {
    if (!accept(event)) return;
    spoiled = fingers.size > 0 || !event.isPrimary || event.isTrusted === false;
    fingers.set(event.pointerId, { x: event.clientX, y: event.clientY, t: event.timeStamp, count: follows(event) ? last.count + 1 : 1, at: event });
    last = null;
    if (!spoiled) timer = setTimeout(hold, QUICK, event.pointerId);
  });
  target.addEventListener("pointermove", (event) => {
    const finger = fingers.get(event.pointerId);
    if (!finger) return;
    if (far(finger, event)) spoil();
    else finger.at = event;
  });
  addEventListener(
    "pointerup",
    (event) => {
      const finger = fingers.get(event.pointerId);
      if (!finger) return;
      fingers.delete(event.pointerId);
      clearTimeout(timer);
      if (spoiled || fingers.size || far(finger, event) || event.timeStamp - finger.t >= QUICK) return;
      last = { x: event.clientX, y: event.clientY, t: event.timeStamp, count: finger.count };
      done(event, finger.count);
    },
    true,
  );
  addEventListener(
    "pointercancel",
    (event) => {
      if (fingers.delete(event.pointerId)) spoil();
    },
    true,
  );
}

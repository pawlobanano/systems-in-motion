import { fresh } from "../web/place.js";
import { ruler } from "../web/ruler.js";
import { runOf } from "../web/runs.js";
import { lessons } from "./lessons.mjs";
import { box, find, go, replay, run } from "./page.mjs";

export const FRAME = 1 / 60;
export const [LEFT, WIDE] = [48, 316];
export const zone = find("drawer", ({ classes }) => classes.has("tape"));
export const [track, range] = zone.children;
export const [row, handle] = track.children;
export const counter = find("drawer", ({ classes }) => classes.has("count"));
export const [number, name] = counter.children;
export const kept = [];
const set = {};
const ring = {};
track.style.setProperty = (key, value) => (set[key] = Number(value));
box("pause").style.setProperty = (key, value) => (ring[key] = Number(value));
Object.assign(track, { clientWidth: WIDE, getBoundingClientRect: () => ({ left: LEFT, width: WIDE }) });
zone.setPointerCapture = (id) => kept.push(id);

export function loopOf(lesson, step) {
  const { steps, lab } = lessons.find(({ id }) => id === lesson);
  const { scene } = step === "lab" ? lab.step(fresh(lab)) : steps[step - 1];
  const [Run] = runOf(scene);
  const story = new Run(scene, { paused: () => true });
  const loop = { length: story.length, events: story.events() };
  return { ...loop, track: ruler(loop) };
}

export const at = () => set["--at"];
export const spot = () => LEFT + at() * WIDE;
export const time = () => Number(range.value);
export const played = () => ring["--played"];
export const now = () => Number(number.children[0].textContent);
export const shown = () => number.children.map(({ textContent }) => textContent).join("");
export const said = () => name.textContent.replaceAll("\u00a0", " ");
export const parts = () => row.children.filter(({ classes }) => classes.has("part"));
export const having = (word) => parts().flatMap(({ classes }, i) => (classes.has(word) ? [i + 1] : []));
export const film = (seconds, look) => Array.from({ length: Math.round(seconds / FRAME) }, () => (run(FRAME), look()));
export const frames = (count) => Array.from({ length: count }, () => [...world.tickers].map((tick) => tick(FRAME)).some(Boolean));

export const clock = { t: 0 };
export const send = (type, x, { id = 1, y = 70, after = 16, pointerType = "touch", button = 0, ctrlKey = false } = {}) => zone.send(type, { pointerId: id, pointerType, clientX: x, clientY: y, button, ctrlKey, timeStamp: (clock.t += after) });
export const tap = (x, more) => {
  send("pointerdown", x, more);
  send("pointerup", x, more);
};

export const pause = (step, seconds = 0.1, lesson = "transactional-outbox") => {
  go("#/load-balancing/1");
  go(`#/${lesson}/${step}`);
  run(3);
  replay();
  run(seconds);
  box("pause").click();
  run(FRAME);
};

export const preview = (step) => {
  pause(step);
  go("#/load-balancing/1");
  go(`#/transactional-outbox/${step}`);
  run(FRAME);
};

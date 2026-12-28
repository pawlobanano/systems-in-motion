const STAGE = "transactional-outbox";
const FRONTS = { start: 0, end: 1 };

const split = (hash) => hash.split("?")[0].match(/^#\/([^/]+)(?:\/(.*))?$/) ?? [];

const named = (hash) => Object.keys(FRONTS).find((name) => hash === `#/${name}`);

export const bare = (hash) => !split(hash)[1];

export const known = (hash, lessons) => bare(hash) || Boolean(named(hash)) || hash === "#/lab" || lessons.some(({ id }) => id === split(hash)[1]);

const page = (front, lessons) => ({ front, lab: false, lesson: lessons.find(({ id }) => id === STAGE), index: FRONTS[front] });

export function where(hash, lessons, opens = false) {
  const front = named(hash) ?? (opens && bare(hash) && "start");
  if (front) return page(front, lessons);
  const first = hash === "#/lab" && lessons.find((l) => l.lab);
  const [, id, part] = split(hash);
  const lesson = first || (lessons.find((l) => l.id === id) ?? lessons[0]);
  if (lesson.lab && (first || part === "lab")) return { lab: true, lesson, index: 0 };
  return { lab: false, lesson, index: Math.max(1, Math.min(parseInt(part) || 1, lesson.steps.length)) - 1 };
}

export const href = ({ front, lab, lesson, index }) => (front ? `#/${front}` : `#/${lesson.id}/${lab ? "lab" : index + 1}`);

export const key = ({ front, lab, lesson, index }) => front ?? `${lesson.id}/${lab ? "lab" : index}`;

const line = (lessons) => [...lessons.flatMap((lesson) => [...lesson.steps.map((_, index) => ({ lab: false, lesson, index })), ...(lesson.lab ? [{ lab: true, lesson, index: 0 }] : [])]), page("end", lessons)];

export function beside(here, lessons, way) {
  const all = line(lessons);
  return all[all.findIndex((place) => key(place) === key(here)) + way] ?? null;
}

export function onward(here, lessons, opened) {
  const to = beside(here, lessons, 1);
  const missed = to?.front && lessons.find((lesson) => lesson !== here.lesson && !opened(lesson));
  return missed ? { lab: false, lesson: missed, index: 0 } : to;
}

export const fresh = ({ controls }) => Object.fromEntries(controls.map(({ id, start }) => [id, start]));

export const views = (lab, values) => lab.controls.flatMap(({ id, options = [] }) => options.map((option) => lab.step({ ...values, [id]: option.id }).scene));

export const atStart = ({ controls }, values) => controls.every(({ id, start }) => values[id] === start);

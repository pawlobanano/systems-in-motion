const pair = (value) => (value === undefined ? "" : typeof value === "string" ? value : [value.pl, value.en].flat().join(" "));

const fold = (text) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f\u2060]/g, "")
    .replace(/ł/g, "l")
    .replace(/[^\p{L}\p{N}]+/gu, " ");

const index = (...values) => ` ${fold(values.map(pair).join(" "))}`;

const every = (words) => (text) => words.every((word) => text.includes(` ${word}`));

const without = (words, text) => words.filter((word) => !every([word])(text));

function match(words, section, lesson) {
  const name = index(lesson.title);
  if (every(words)(name)) return { step: -1, rank: 0 };
  const steps = lesson.steps ?? [];
  const titles = steps.map(({ title, short }) => index(title, short));
  const titled = titles.findIndex(every(without(words, name)));
  if (titled >= 0) return { step: titled, rank: 1 };
  const head = index(lesson.title, lesson.summary, lesson.level, lesson.words, section.title);
  if (every(words)(head)) return { step: -1, rank: 2 };
  const texts = steps.map(({ takeaway, body, watch }, i) => titles[i] + index(takeaway, body, watch));
  const step = texts.findIndex(every(without(words, head)));
  return step >= 0 ? { step, rank: 3 } : null;
}

const best = ({ hits }) => Math.min(...hits.map(({ rank }) => rank));

export function find(course, query) {
  const words = fold(query).split(" ").filter(Boolean);
  return course
    .map((section) => ({
      title: section.title,
      hits: section.lessons
        .map((lesson) => ({ lesson, ...match(words, section, lesson) }))
        .filter((hit) => "rank" in hit)
        .toSorted((a, b) => a.rank - b.rank),
    }))
    .filter(({ hits }) => hits.length > 0)
    .toSorted((a, b) => best(a) - best(b));
}

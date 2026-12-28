export const TAKEAWAY = "takeaway";

const RANGE = 3;

const rank = (part) => (part === TAKEAWAY ? -1 : part);

const parts = (item) => [item.part].flat().toSorted((a, b) => rank(a) - rank(b));

function number(seen, value) {
  if (!seen.includes(value)) seen.push(value);
  return seen.indexOf(value) + 1;
}

export function refs(lesson) {
  const order = [];
  const quotes = lesson.sources.map(() => []);
  const steps = lesson.steps.map((step) =>
    (step.proof ?? [])
      .map((item) => ({ item, parts: parts(item) }))
      .toSorted((a, b) => rank(a.parts[0]) - rank(b.parts[0]))
      .map((row) => ({ ...row, source: number(order, row.item.source), quote: number(quotes[row.item.source], row.item.quote) })),
  );
  lesson.sources.forEach((_, index) => number(order, index));
  return { order, steps };
}

export const label = (row) => `${row.source}.${row.quote}`;

export function markers(rows, part) {
  const runs = [];
  const mine = rows.filter((row) => row.parts.includes(part));
  for (const row of mine.toSorted((a, b) => a.source - b.source || a.quote - b.quote)) {
    const run = runs.at(-1);
    const last = run?.at(-1);
    if (last?.source !== row.source || last.quote + 1 < row.quote) runs.push([row]);
    else if (last.quote < row.quote) run.push(row);
  }
  return runs
    .flatMap((run) => (run.length < RANGE ? run.map((row) => [row]) : [run]))
    .map((run) => ({ text: run.length > 1 ? `${label(run[0])}–${label(run.at(-1))}` : label(run[0]), numbers: run.map(label) }));
}

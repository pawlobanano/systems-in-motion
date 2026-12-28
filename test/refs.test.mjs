import assert from "node:assert/strict";
import { test } from "node:test";
import { course } from "./lessons.mjs";
import { TAKEAWAY, label, markers, refs } from "../web/refs.js";

const SOURCES = ["a", "b", "c", "d"].map((title) => ({ title, url: `https://example.test/${title}` }));
let serial = 0;
const cite = (source, part, quote = `quote ${++serial}`) => ({ quote, source, part });
const lesson = (...steps) => ({ sources: SOURCES, steps: steps.map((proof) => ({ proof })) });
const numbers = (rows) => rows.map(label);
const rows = (...pairs) => pairs.map(([source, quote]) => ({ source, quote, parts: [0] }));
const shown = (list, part = 0) => markers(list, part).map((mark) => mark.text);

test("a step reads its takeaway first, then the body paragraphs in order, then the data order inside one part", () => {
  const { steps } = refs(lesson([cite(0, 1, "late"), cite(1, 0, "first paragraph"), cite(2, TAKEAWAY, "point"), cite(1, 1, "later")]));
  assert.deepEqual(
    steps[0].map((row) => row.item.quote),
    ["point", "first paragraph", "late", "later"],
  );
  assert.deepEqual(
    steps[0].map((row) => row.parts),
    [[TAKEAWAY], [0], [1], [1]],
  );
});

test("a proof item with a list of parts gives one row, with its parts in reading order", () => {
  const { steps } = refs(lesson([cite(0, [2, TAKEAWAY, 0], "three parts"), cite(1, 1, "one part")]));
  assert.deepEqual(
    steps[0].map((row) => row.parts),
    [[TAKEAWAY, 0, 2], [1]],
  );
  assert.deepEqual(numbers(steps[0]), ["1.1", "2.1"]);
});

test("a proof item with a list of parts is read at the first of its parts in reading order, whatever the list order", () => {
  const { steps } = refs(lesson([cite(0, 0, "paragraph"), cite(1, [2, TAKEAWAY], "list"), cite(2, [1, 0], "second list"), cite(3, 0, "after")]));
  assert.deepEqual(
    steps[0].map((row) => row.item.quote),
    ["list", "paragraph", "second list", "after"],
  );
  assert.deepEqual(numbers(steps[0]), ["1.1", "2.1", "3.1", "4.1"]);
});

test("a source first cited by a proof item with a list of parts gets its number at the first of those parts", () => {
  const { order, steps } = refs(lesson([cite(3, 0), cite(2, [1, TAKEAWAY])], [cite(0, [0, 1]), cite(1, TAKEAWAY)]));
  assert.deepEqual(order, [2, 3, 1, 0]);
  assert.deepEqual(numbers(steps[0]), ["1.1", "2.1"]);
  assert.deepEqual(numbers(steps[1]), ["3.1", "4.1"]);
});

test("inside one part the proof items keep the data order, whatever their source index and their quote text", () => {
  const { order, steps } = refs(lesson([cite(2, 0, "b"), cite(0, 0, "a")]));
  assert.deepEqual(
    steps[0].map((row) => row.item.quote),
    ["b", "a"],
  );
  assert.deepEqual(order, [2, 0, 1, 3]);
  assert.deepEqual(numbers(steps[0]), ["1.1", "2.1"]);
});

test("paragraph 10 is read after paragraph 2", () => {
  const { steps } = refs(lesson([cite(0, 10, "late"), cite(1, 2, "early")]));
  assert.deepEqual(
    steps[0].map((row) => row.item.quote),
    ["early", "late"],
  );
});

test("a source gets its number at its first citation in the reading order of the lesson", () => {
  const { order, steps } = refs(lesson([cite(3, 0), cite(1, TAKEAWAY)], [cite(0, 1), cite(3, 0), cite(2, TAKEAWAY)]));
  assert.deepEqual(order, [1, 3, 2, 0]);
  assert.deepEqual(numbers(steps[0]), ["1.1", "2.1"]);
  assert.deepEqual(numbers(steps[1]), ["3.1", "2.2", "4.1"]);
});

test("the quote counter of a source runs through the whole lesson", () => {
  const { steps } = refs(lesson([cite(0, 0, "one"), cite(0, 1, "two")], [cite(1, 0, "other")], [cite(0, 1, "four"), cite(0, TAKEAWAY, "three")]));
  assert.deepEqual(numbers(steps[0]), ["1.1", "1.2"]);
  assert.deepEqual(numbers(steps[1]), ["2.1"]);
  assert.deepEqual(numbers(steps[2]), ["1.3", "1.4"]);
});

test("a source that no quote cites gets the next number after the cited ones, in data order", () => {
  assert.deepEqual(refs(lesson([cite(2, 0)])).order, [2, 0, 1, 3]);
  assert.deepEqual(refs(lesson([])).order, [0, 1, 2, 3]);
});

test("the same quote from the same source keeps one number when it is cited again", () => {
  const { steps } = refs(lesson([cite(0, 0, "same"), cite(0, 1, "next")], [cite(0, TAKEAWAY, "same"), cite(1, 0, "same"), cite(0, 1, "new")]));
  assert.deepEqual(numbers(steps[0]), ["1.1", "1.2"]);
  assert.deepEqual(numbers(steps[1]), ["1.1", "2.1", "1.3"]);
});

test("a quote that one step cites two times keeps one number", () => {
  const { steps } = refs(lesson([cite(0, 1, "same"), cite(0, TAKEAWAY, "same"), cite(0, 1, "other")]));
  assert.deepEqual(numbers(steps[0]), ["1.1", "1.1", "1.2"]);
});

test("the same quote text from another source gets the next number of that source", () => {
  const { steps } = refs(lesson([cite(0, 0, "same"), cite(1, 0, "own"), cite(1, 1, "same")]));
  assert.deepEqual(numbers(steps[0]), ["1.1", "2.1", "2.2"]);
});

test("a step with no proof has no rows", () => {
  const { order, steps } = refs({ sources: SOURCES, steps: [{}, { proof: [cite(1, 0)] }] });
  assert.deepEqual(steps[0], []);
  assert.deepEqual(numbers(steps[1]), ["1.1"]);
  assert.equal(order[0], 1);
});

test("the numbers come from the lesson alone: the same lesson gives the same numbers, and the lesson stays as it was", () => {
  const input = lesson([cite(1, 1), cite(0, TAKEAWAY)]);
  const before = JSON.stringify(input);
  assert.deepEqual(refs(input), refs(input));
  assert.equal(JSON.stringify(input), before);
});

test("a part has one marker for each number, in ascending order", () => {
  assert.deepEqual(shown(rows([2, 1])), ["2.1"]);
  assert.deepEqual(shown(rows([5, 1], [1, 3], [3, 2])), ["1.3", "3.2", "5.1"]);
  assert.deepEqual(shown(rows([1, 10], [1, 2])), ["1.2", "1.10"]);
});

test("a marker of source 10 comes after a marker of source 2", () => {
  assert.deepEqual(shown(rows([10, 1], [2, 1])), ["2.1", "10.1"]);
});

test("two numbers in a row from one source stay two markers", () => {
  assert.deepEqual(shown(rows([3, 1], [3, 2])), ["3.1", "3.2"]);
});

test("three or more numbers in a row from one source become one marker with a range and an en dash", () => {
  assert.deepEqual(shown(rows([4, 2], [4, 3], [4, 4], [5, 1])), ["4.2–4.4", "5.1"]);
  assert.deepEqual(shown(rows([1, 4], [1, 2], [1, 1], [1, 3])), ["1.1–1.4"]);
  assert.deepEqual(shown(rows([1, 1], [1, 2], [1, 4], [1, 5], [1, 6])), ["1.1", "1.2", "1.4–1.6"]);
});

test("numbers in a row from different sources make no range", () => {
  assert.deepEqual(shown(rows([1, 1], [2, 2], [3, 3])), ["1.1", "2.2", "3.3"]);
  assert.deepEqual(shown(rows([1, 2], [1, 3], [2, 4])), ["1.2", "1.3", "2.4"]);
});

test("each marker names every number that it stands for", () => {
  assert.deepEqual(
    markers(rows([4, 2], [4, 3], [4, 4], [5, 1]), 0).map((mark) => mark.numbers),
    [["4.2", "4.3", "4.4"], ["5.1"]],
  );
  assert.deepEqual(markers(rows([3, 2], [3, 1]), 0).map((mark) => mark.numbers), [["3.1"], ["3.2"]]);
});

test("a repeated quote gives one marker and one number", () => {
  assert.deepEqual(shown(rows([2, 1], [2, 1], [2, 2])), ["2.1", "2.2"]);
  assert.deepEqual(shown(rows([2, 1], [2, 2], [2, 2], [2, 3])), ["2.1–2.3"]);
  assert.deepEqual(markers(rows([2, 1], [2, 2], [2, 2], [2, 3]), 0)[0].numbers, ["2.1", "2.2", "2.3"]);
});

test("a part with no quote has no marker", () => {
  assert.deepEqual(markers([], 0), []);
  assert.deepEqual(shown(rows([1, 1]), TAKEAWAY), []);
});

test("a quote with a list of parts shows the same marker in each of its parts and no other part", () => {
  const { steps } = refs(lesson([cite(0, [TAKEAWAY, 1], "both"), cite(1, 1, "paragraph")]));
  assert.deepEqual(shown(steps[0], TAKEAWAY), ["1.1"]);
  assert.deepEqual(shown(steps[0], 1), ["1.1", "2.1"]);
  assert.deepEqual(shown(steps[0], 0), []);
});

test("a range takes only the numbers of its own part, also when a quote has a list of parts", () => {
  const { steps } = refs(lesson([cite(0, 1, "a"), cite(0, [TAKEAWAY, 1], "b"), cite(0, 1, "c"), cite(0, 0, "d")]));
  assert.deepEqual(numbers(steps[0]), ["1.1", "1.2", "1.3", "1.4"]);
  assert.deepEqual(shown(steps[0], TAKEAWAY), ["1.1"]);
  assert.deepEqual(shown(steps[0], 0), ["1.2"]);
  assert.deepEqual(shown(steps[0], 1), ["1.1", "1.3", "1.4"]);
  const { steps: joined } = refs(lesson([cite(0, [TAKEAWAY, 1], "b"), cite(0, 1, "a"), cite(0, 1, "c")]));
  assert.deepEqual(shown(joined[0], 1), ["1.1–1.3"]);
  assert.deepEqual(markers(joined[0], 1)[0].numbers, ["1.1", "1.2", "1.3"]);
  assert.deepEqual(shown(joined[0], TAKEAWAY), ["1.1"]);
});

for (const real of course.flatMap((section) => section.lessons).filter((lesson) => lesson.steps)) {
  test(`${real.id}: each step body has the same number of paragraphs in Polish and in English`, () => {
    for (const step of real.steps) {
      assert.ok(Array.isArray(step.body.pl) && Array.isArray(step.body.en));
      assert.equal(step.body.pl.length, step.body.en.length);
    }
  });

  test(`${real.id}: each proof item names a source of the lesson and one or more parts of its step, each part once`, () => {
    const { steps } = refs(real);
    real.steps.forEach((step, s) => {
      for (const { item, parts } of steps[s]) {
        assert.ok(Number.isInteger(item.source) && item.source >= 0 && item.source < real.sources.length, `source of "${item.quote}"`);
        assert.ok(parts.length > 0 && new Set(parts).size === parts.length, `parts of "${item.quote}"`);
        for (const part of parts) {
          if (part === TAKEAWAY) assert.ok(step.takeaway, `takeaway for "${item.quote}"`);
          else assert.ok(Number.isInteger(part) && part >= 0 && part < step.body.pl.length, `part ${part} of "${item.quote}"`);
        }
      }
    });
  });

  test(`${real.id}: a step cites each quote once, so its sources view shows each quote once`, () => {
    for (const step of refs(real).steps) assert.equal(new Set(step.map(label)).size, step.length);
  });

  test(`${real.id}: the sources have the numbers 1 to n, and each quote number starts with the number of its source`, () => {
    const { order, steps } = refs(real);
    assert.deepEqual(
      order.toSorted((a, b) => a - b),
      real.sources.map((_, index) => index),
    );
    for (const row of steps.flat()) assert.equal(order[row.source - 1], row.item.source);
  });

  test(`${real.id}: each marker is one number or one range, and each quote of a part is in one marker of that part`, () => {
    for (const step of refs(real).steps) {
      for (const part of new Set(step.flatMap((row) => row.parts))) {
        const marks = markers(step, part);
        for (const mark of marks) assert.match(mark.text, /^\d+\.\d+(–\d+\.\d+)?$/);
        assert.deepEqual(marks.flatMap((mark) => mark.numbers).toSorted(), [...new Set(step.filter((row) => row.parts.includes(part)).map(label))].toSorted());
      }
    }
  });
}

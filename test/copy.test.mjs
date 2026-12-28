import assert from "node:assert/strict";
import { test } from "node:test";
import { page } from "../web/caption.js";
import { cite, plain } from "../web/copy.js";
import { lessons } from "./lessons.mjs";
import { fresh } from "../web/place.js";
import { UI } from "../web/words.js";

const LANGS = ["pl", "en"];
const text = (lesson, index, inLab, lang) => plain(page({ lesson, index, lab: inLab, step: inLab ? lesson.lab.step(fresh(lesson.lab)) : lesson.steps[index] }, UI[lang], lang, () => true), UI[lang]);
const all = LANGS.flatMap((lang) => lessons.flatMap((lesson) => [...(lesson.lab ? [text(lesson, 0, true, lang)] : []), ...lesson.steps.map((_, index) => text(lesson, index, false, lang))]));

test("the title, the key point, the list, the paragraphs and the sources stand in this order", () => {
  const p = {
    title: "Title",
    takeaway: "Point.",
    body: ["One.", "Two."],
    watch: ["Dot", "Ring"],
    cited: [
      { title: "Book: A", url: "https://a.example/x#y" },
      { title: "B", url: "https://b.example" },
    ],
  };
  assert.equal(plain(p, UI.en), "Title\n\nKey point: Point.\n\nWatch for:\n- Dot\n- Ring\n\nOne.\n\nTwo.\n\nSources:\n- Book: A\n  https://a.example/x#y\n- B\n  https://b.example");
});

test("an absent part leaves no name and no empty line", () => {
  assert.equal(plain({ title: "Title", body: ["One."], watch: [], cited: [] }, UI.pl), "Title\n\nOne.");
});

test("the text of every step and lab has plain spaces only", () => {
  for (const words of all) {
    assert.doesNotMatch(words, /[\u00a0\u00ad\u200b\u202f\u2060]/);
    assert.doesNotMatch(words, /undefined|\n{3}| $/m);
  }
});

test("the text of a lab holds its first line after the title", () => {
  const lesson = lessons.find(({ id }) => id === "transactional-outbox");
  const { title, lead } = lesson.lab.step(fresh(lesson.lab));
  assert.ok(text(lesson, 0, true, "en").startsWith(`${title.en}\n\n${lead.en}\n\n`));
});

test("a step ends with the full links of its own sources", () => {
  const [lesson] = lessons;
  const links = text(lesson, 2, false, "pl").split("Źródła:")[1].match(/https:\S+/g);
  assert.deepEqual(
    links,
    [1, 3].map((source) => lesson.sources[source].url),
  );
});

test("a quote stands in quotation marks above its source and the full link", () => {
  assert.equal(cite({ quote: "It works.", title: "Book: A", url: "https://a.example/x#y" }), "“It works.”\nBook: A\nhttps://a.example/x#y");
});

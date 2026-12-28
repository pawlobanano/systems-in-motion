import assert from "node:assert/strict";
import { test } from "node:test";
import { crowd, page as draw } from "../web/caption.js";
import { lessons } from "./lessons.mjs";
import transactionalOutbox from "../web/lessons/transactional-outbox.js";
import { label } from "../web/refs.js";
import { fresh } from "../web/place.js";
import { UI } from "../web/words.js";

const page = (lesson, index, lab, ...rest) => draw({ lesson, index, lab, step: lab ? lesson.lab.step(fresh(lesson.lab)) : lesson.steps[index] }, ...rest);

const balancing = lessons.find((lesson) => lesson.id === "load-balancing");

function counter(value) {
  const touch = () => {
    touch.calls++;
    return value;
  };
  touch.calls = 0;
  return touch;
}

test("the lab body uses the touch line as line 0 only when touch() is true", () => {
  const ui = UI.pl;
  const mouse = page(balancing, 0, true, ui, "pl", counter(false));
  assert.deepEqual([mouse.chapter, mouse.where, mouse.title, mouse.rows], ["experiment", "Laboratorium", "Zepsuj serwer i patrz", []]);
  assert.equal(mouse.body[0], "Ustaw ruch suwakiem. Kliknij serwer, żeby go zepsuć albo naprawić, a z klawiszem Shift, żeby go spowolnić.");
  assert.equal(mouse.watch.length, 4);
  const touch = page(balancing, 0, true, ui, "pl", counter(true));
  assert.equal(touch.body[0], "Ustaw ruch suwakiem. Dotknij serwera, a potem „Zepsuj serwer” albo „Spowolnij serwer”.");
  assert.deepEqual(touch.body.slice(1), mouse.body.slice(1));
  assert.equal(page(balancing, 0, true, UI.en, "en", counter(true)).body[0], "Set the traffic with the slider. Tap a server, then “Break server” or “Slow server down”.");
});

test("touch() is not called for a lesson step and is called once in the lab", () => {
  const touch = counter(true);
  for (let index = 0; index < balancing.steps.length; index++) page(balancing, index, false, UI.pl, "pl", touch);
  assert.equal(touch.calls, 0);
  page(balancing, 0, true, UI.pl, "pl", touch);
  assert.equal(touch.calls, 1);
});

test("a lesson step gives the step text in the language", () => {
  const pl = page(balancing, 1, false, UI.pl, "pl", counter(false));
  assert.deepEqual([pl.chapter, pl.where, pl.title], ["solution", "Krok 2/3", "Load balancer przed pulą serwerów"]);
  assert.match(pl.takeaway, /^Pulę serwerów można powiększać/);
  assert.deepEqual([pl.body.length, pl.watch.length], [2, 2]);
  const en = page(balancing, 0, false, UI.en, "en", counter(false));
  assert.deepEqual([en.chapter, en.where, en.title], ["problem", "Step 1/3", "One server at its limit"]);
  assert.match(en.takeaway, /^One server is both a capacity/);
  assert.deepEqual([en.body.length, en.watch.length], [2, 3]);
});

test("sources only on the last step, in reference order", () => {
  assert.equal(page(balancing, 0, false, UI.pl, "pl", counter(false)).sources, null);
  assert.equal(page(balancing, 1, false, UI.pl, "pl", counter(false)).sources, null);
  assert.deepEqual(
    page(balancing, 2, false, UI.pl, "pl", counter(false)).sources.map((source) => source.title),
    [
      "Google SRE Book: Load Balancing at the Frontend",
      "Google SRE Book: Addressing Cascading Failures",
      "AWS: Edit target group attributes for your Application Load Balancer (routing algorithm)",
      "AWS: Health checks for Application Load Balancer target groups",
    ],
  );
});

test("cited holds the distinct sources of the step in reference order and rows are the reference rows of the step", () => {
  const steps = [0, 1, 2].map((index) => page(balancing, index, false, UI.en, "en", counter(false)));
  assert.deepEqual(
    steps.map((p) => p.cited.map((source) => balancing.sources.indexOf(source))),
    [
      [0, 1],
      [0, 2],
      [1, 3],
    ],
  );
  assert.deepEqual(
    steps.map((p) => p.rows.map(label)),
    [
      ["1.1", "2.1", "2.2"],
      ["1.2", "1.3", "1.4", "3.1", "3.2", "3.3"],
      ["2.3", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6"],
    ],
  );
});

test("each step has the sentence of its still picture, and so has the lab of load balancing", () => {
  const sentences = (lang) => transactionalOutbox.steps.map((_, index) => page(transactionalOutbox, index, false, UI[lang], lang, counter(false)).alt);
  assert.deepEqual(sentences("pl"), [
    "Serwis pada po zapisie zamówienia. Wiadomość przepada, a magazyn nie pakuje paczki.",
    "Serwis pada po commicie. Message relay wysyła wiadomość z outboxa, a magazyn pakuje paczkę.",
    "Message relay wysyła tę samą wiadomość drugi raz. Magazyn zna jej numer i nie pakuje drugiej paczki.",
    "Magazyn padł, zanim zapisał numer 1 na liście. Wiadomość przyszła jeszcze raz i są dwie paczki z numerem 1.",
    "Wiersz 1 jest zapisany, ale message relay pyta już tylko o numery większe niż 2. Brakuje paczki 1.",
  ]);
  assert.deepEqual(sentences("en"), [
    "The service crashes after it saves the order. The message is lost, and the warehouse packs no parcel.",
    "The service crashes after the commit. The relay sends the message from the outbox, and the warehouse packs the parcel.",
    "The relay sends the same message a second time. The warehouse knows its number and packs no second parcel.",
    "The warehouse crashed before it saved number 1 on the list. The message came again, and there are two parcels with number 1.",
    "Row 1 is saved, but the relay now asks only for numbers greater than 2. Parcel 1 is missing.",
  ]);
  assert.deepEqual(balancing.steps.map((_, index) => page(balancing, index, false, UI.pl, "pl", counter(false)).alt), [
    "app-1 jest przeciążony: jego kolejka jest pełna, a nowe żądanie zostało odrzucone. Włącz odtwarzanie, żeby zobaczyć, jak kolejka rośnie.",
    "Load balancer wysyła żądania po kolei do app-1, app-2 i app-3, a w kolejkach nic nie czeka. Włącz odtwarzanie, żeby zobaczyć ruch.",
    "app-3 padł i kilka żądań skończyło się błędem. Ruch idzie już tylko do app-1 i app-2. Włącz odtwarzanie, żeby zobaczyć awarię od początku.",
  ]);
  assert.equal(page(balancing, 0, true, UI.pl, "pl", counter(false)).alt, "Load balancer rozdziela żądania między serwery. Włącz odtwarzanie, a potem zepsuj albo spowolnij jeden z nich.");
});

test("a title that reaches the word of the panel says so, a short one does not, and a second measure finds the same", () => {
  const names = new Set();
  let end = 300;
  let height = 24;
  globalThis.getComputedStyle = () => ({ lineHeight: "24px" });
  globalThis.document = { createRange: () => ({ selectNodeContents() {}, getBoundingClientRect: () => ({ right: end }) }) };
  const parts = {
    ".eyebrow": { classList: { remove() {}, toggle() {} }, scrollWidth: 0, clientWidth: 0 },
    h1: {
      get offsetHeight() {
        return names.has("tall-title") ? 48 : height;
      },
    },
    ".word": { getBoundingClientRect: () => ({ left: names.has("wide-title") ? 380 : 330 }) },
  };
  const box = { querySelector: (name) => parts[name], style: { setProperty() {} }, classList: { toggle: (name, on) => (on ? names.add(name) : names.delete(name)), remove: (...past) => past.forEach((name) => names.delete(name)) } };
  crowd(box);
  assert.deepEqual([...names], []);
  end = 371;
  crowd(box);
  assert.deepEqual([...names], ["wide-title"]);
  height = 72;
  for (let i = 0; i < 2; i++) {
    crowd(box);
    assert.deepEqual([...names], ["tall-title", "wide-title"]);
  }
});

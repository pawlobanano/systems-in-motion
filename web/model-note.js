import { $ } from "./dom.js";
import { field } from "./field.js";
import { note } from "./note.js";
import { notice } from "./notice.js";
import { MONTHS } from "./words.js";

export function modelNote({ prefs, space, sheet, allow, changed }) {
  let before = null;
  let all = null;
  let here = null;
  let asked = false;
  let failed = false;
  let coming = null;

  function lower() {
    before = null;
    if (!space.frame() || sheet().height === "peek") return;
    const text = $("caption").querySelector(".scroll");
    before = { height: sheet().height === "full" ? "full" : "half", text, top: text.scrollTop };
    sheet().set("peek");
  }

  const own = note($("model"), {
    form: () => (space.frame() ? "field" : "inline"),
    frame: field,
    allow() {
      asked = !all && !failed;
      if (asked) load();
      if (asked || !allow()) return false;
      lower();
      return true;
    },
    changed() {
      space.placeBars();
      changed();
    },
    left() {
      if (!before) return;
      sheet().set(before.height);
      before.text.scrollTop = before.top;
    },
  });

  function draw() {
    const { lesson, step } = here;
    own.render(all?.[lesson.id][step.note], { ...prefs, asOf: MONTHS[prefs.lang].format(new Date(lesson.checked)) });
    if (failed) own.draw(notice(prefs.trouble("note"), () => location.reload()));
  }

  function load() {
    coming ??= import("./lessons/notes.js").then(come, miss);
  }

  function come({ notes }) {
    all = notes;
    shows();
  }

  function miss(error) {
    console.warn(error);
    failed = true;
    shows();
  }

  function shows() {
    draw();
    if (asked) own.press();
    asked = false;
  }

  return {
    ...own,
    load,
    render(place, fresh, moved) {
      here = place;
      draw();
      if (moved || (fresh && !space.frame())) own.close();
    },
    watch() {
      new ResizeObserver(() => {
        if (!space.frame()) return;
        own.fit();
        changed();
      }).observe($("model-note"));
    },
  };
}

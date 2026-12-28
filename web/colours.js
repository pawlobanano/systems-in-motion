import { $ } from "./dom.js";
import { HUES } from "./hues.js";

export function colours({ engine, prefs, versus }) {
  const root = document.documentElement;
  const bar = () => (document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue("--page"));
  const scene = ({ id }) => engine.world.tint(HUES[id]);

  function page({ id }) {
    if (root.dataset.lesson === id) return;
    root.dataset.lesson = id;
    bar();
  }

  return {
    page,
    scene,
    lesson(lesson) {
      page(lesson);
      $("caption").dataset.lesson = lesson.id;
      scene(lesson);
    },
    theme() {
      const theme = prefs.scheme();
      root.dataset.theme = theme;
      bar();
      engine.diorama.setTheme(theme);
      versus.dress();
    },
  };
}

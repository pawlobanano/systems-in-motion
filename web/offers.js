import { course, pass } from "./share.js";

const SAID = 2000;

export function offers({ words, install, kept, renew, asked, steps }) {
  const { tie } = words;
  const said = (glyph, name, line = "") => ({ glyph, name: tie(name), line: tie(line) });
  const heard = new Set();
  let result = "";
  let timer = 0;

  const version = {
    read: () => (kept.waits() ? said("renew", words.ui.update.name, words.ui.update.line) : null),
    follow: (run) => kept.follow(run),
    press: (leave) => leave(renew),
  };

  function tell(next) {
    result = next;
    heard.forEach((run) => run());
  }

  const sharing = {
    read() {
      const { share } = words.ui.outline;
      return result ? { ...said(result === "done" ? "check" : "link", words.ui.fronts.end.share[result]), told: true } : said("link", share);
    },
    async press(leave, box) {
      const next = await pass(box, course(words.ui.fronts.end.share.text));
      if (!next) return;
      clearTimeout(timer);
      tell(next);
      timer = setTimeout(() => tell(""), SAID);
    },
  };

  const installation = {
    read() {
      const { name, anywhere, apart } = words.ui.install;
      const way = install.way();
      return way ? said("install", name, way === "prompt" ? anywhere : apart) : null;
    },
    press(leave) {
      asked();
      if (install.way() === "prompt") install.ask().then((taken) => taken && leave());
      else leave(steps);
    },
  };

  const present = () => (install.inside() ? sharing : installation);
  const invitation = {
    read: () => present().read(),
    follow(run) {
      heard.add(run);
      install.follow(run);
    },
    press: (leave, box) => present().press(leave, box),
  };

  return { version, invitation };
}

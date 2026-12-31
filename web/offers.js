export function offers({ words, install, kept, renew, asked, steps }) {
  const { tie } = words;
  const said = (glyph, name, line) => ({ glyph, name: tie(name), line: tie(line) });

  const version = {
    read: () => (kept.waits() ? said("renew", words.ui.update.name, words.ui.update.line) : null),
    follow: (run) => kept.follow(run),
    press: (leave) => leave(renew),
  };

  const installation = {
    read() {
      const { name, anywhere, apart } = words.ui.install;
      const way = install.way();
      return way ? said("install", name, way === "prompt" ? anywhere : apart) : null;
    },
    follow: (run) => install.follow(run),
    press(leave) {
      asked();
      if (install.way() === "prompt") install.ask().then((taken) => taken && leave());
      else leave(steps);
    },
  };

  return { version, installation };
}

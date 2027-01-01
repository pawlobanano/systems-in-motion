const RULES = {
  open: {
    card: ["note", "tray", "encore"],
    note: ["card", "tray", "encore"],
    tray: ["card", "note", "encore"],
    list: ["hover", "card", "tray", "encore"],
    sources: ["hover", "card", "tray", "encore"],
    keys: ["hover", "card", "tray", "encore"],
    install: ["hover", "card", "tray", "encore"],
    news: [],
    tour: ["card", "tray", "encore"],
    upright: ["hover", "tray", "wheel", "news", "list", "sources", "keys", "install", "encore"],
    encore: ["hover"],
  },
  event: {
    step: ["card", "tray", "encore"],
    view: [],
    lang: [],
    panel: ["encore"],
    full: ["card", "tray"],
    rise: ["note"],
    form: ["card", "tray", "note", "news", "list", "sources", "keys", "install"],
    wheel: ["tray", "encore"],
    sleep: ["hover"],
    lost: ["hover", "card", "encore"],
  },
  refuse: {
    hover: ["encore"],
    list: ["sources", "keys", "install", "tour"],
    sources: ["list", "keys", "install", "tour"],
    keys: ["list", "sources", "install", "tour", "upright"],
    install: ["list", "sources", "keys", "tour", "upright"],
    tour: ["list", "sources", "keys", "install", "upright"],
    wheel: ["list", "sources", "keys", "install", "upright"],
    news: ["sources", "keys", "install", "tour", "upright"],
    change: ["card", "note", "tray", "list", "sources", "keys", "install", "tour", "wheel", "upright"],
    tip: ["card", "note", "tray", "list", "sources", "keys", "install", "tour", "upright", "encore"],
    encore: ["card", "tray", "list", "sources", "keys", "install", "tour", "wheel", "upright"],
  },
  escape: ["tray", "card", "note"],
  cover: ["note", "list", "sources", "upright"],
};

export function overlays(members) {
  const shut = (names) => {
    for (const name of names) members[name].close();
  };
  const refused = (name) => (RULES.refuse[name] ?? []).some((other) => members[other].opened());

  return {
    open(name) {
      if (refused(name)) return false;
      shut(RULES.open[name]);
      return true;
    },
    event(name) {
      shut(RULES.event[name]);
    },
    escape: () => RULES.escape.some((name) => members[name].escape()),
    refused,
    covered: () => RULES.cover.some((name) => members[name].covers()),
  };
}

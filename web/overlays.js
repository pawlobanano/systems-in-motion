const RULES = {
  open: {
    card: ["note", "tray", "encore"],
    note: ["card", "tray", "encore"],
    tray: ["card", "note", "encore"],
    list: ["hover", "card", "tray", "encore"],
    sources: ["hover", "card", "tray", "encore"],
    keys: ["hover", "card", "tray", "encore"],
    tour: ["card", "tray", "encore"],
    upright: ["hover", "tray", "wheel", "list", "sources", "keys", "encore"],
    encore: ["hover"],
  },
  event: {
    step: ["card", "tray", "encore"],
    view: [],
    lang: [],
    panel: ["encore"],
    full: ["card", "tray"],
    rise: ["note"],
    form: ["card", "tray", "note", "list", "sources", "keys", "encore"],
    wheel: ["tray", "encore"],
    sleep: ["hover"],
    lost: ["hover", "card", "encore"],
  },
  refuse: {
    hover: ["encore"],
    list: ["sources", "keys", "tour"],
    sources: ["list", "keys", "tour"],
    keys: ["list", "sources", "tour", "upright"],
    tour: ["list", "sources", "keys", "upright"],
    wheel: ["list", "sources", "keys", "upright"],
    tip: ["card", "note", "tray", "list", "sources", "keys", "tour", "upright", "encore"],
    encore: ["card", "tray", "list", "sources", "keys", "tour", "wheel", "upright"],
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

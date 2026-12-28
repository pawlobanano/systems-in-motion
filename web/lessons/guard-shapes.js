export const links = [
  { id: "pages-guard", from: "pages", to: "guard" },
  { id: "guard-app", from: "guard", to: "app" },
  { id: "app-db", from: "app", to: "db" },
  { id: "app-pages", from: "app", to: "pages", by: "message" },
  { id: "pages-db", from: "pages", to: "db", by: "order" },
];
export const open = [{ id: "pages-app", from: "pages", to: "app" }, ...links.slice(2)];
export const asking = links.filter(({ by }) => by !== "message");

export const pages = {
  id: "pages",
  kind: "pages",
  label: { pl: "otwarte strony", en: "open pages" },
  about: { pl: "pokazują listę bestsellerów i czekają na wiadomość o zmianie", en: "show the list of bestsellers and listen for a message about a change" },
  rows: ["unserved"],
};
export const speaking = { ...pages, tongues: true };
export const guard = {
  id: "guard",
  kind: "barrier",
  label: { pl: "strażnik", en: "guard" },
  about: { pl: "decyduje, kto i kiedy przejdzie, a sam nie ma żadnej listy", en: "decides who may pass and when, and has no list itself" },
  rows: ["arm", "stopped"],
};
export const resting = { ...guard, bar: true, rows: ["arm", "rests", "stopped"] };
export const sorting = { ...guard, plates: true };
export const app = {
  id: "app",
  kind: "app",
  niches: 1,
  label: { pl: "aplikacja", en: "application" },
  about: { pl: "trzyma gotową listę we wspólnym cache i zawiadamia strony o zmianie", en: "keeps the finished list in a shared cache and tells the pages about a change" },
  rows: ["kept"],
};
export const bilingual = { ...app, niches: 2, about: { pl: "trzyma w cache dwie listy: polską i angielską", en: "keeps two lists in the cache: a Polish one and an English one" } };
export const database = {
  id: "db",
  kind: "db",
  bays: 2,
  bench: 5,
  label: { pl: "baza danych", en: "database" },
  about: { pl: "wykonuje naraz dwa zapytania, a następne czekają przed nią", en: "runs two queries at a time, and the next ones wait in front of it" },
  rows: ["taken", "before"],
};

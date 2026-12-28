import { app, database, guard, links, pages } from "./guard-shapes.js";

const waiting = { ...pages, about: { pl: "pytają o nową listę, a część z nich strażnik zatrzymuje", en: "ask for the new list, and the guard stops some of them" } };
const counting = { ...guard, counter: true, rows: ["arm", "passed", "stopped"] };
const twins = { ...counting, copies: 2, label: { pl: "2 strażników", en: "2 guards" }, about: { pl: "każdy liczy tylko swoje trzy strony", en: "each counts only its own three pages" } };
const failing = { ...database, stuck: { pl: "zapytanie wisi", en: "query hangs" } };

const wave = { changes: [0.8], group: "one" };

export const tests = [
  {
    id: "guard",
    shape: "guard",
    name: { pl: "Próg", en: "Threshold" },
    title: { pl: "Próg: po ilu żądaniach opada szlaban", en: "Threshold: after how many requests the barrier comes down" },
    hint: { pl: "Kliknij, aby sprawdzić próg strażnika.", en: "Click to test the threshold of the guard." },
    label: { pl: "Sprawdź próg", en: "Test the threshold" },
    watch: {
      pl: ["Licznik na słupku pokazuje, ile żądań przeszło bez kontroli i ile może przejść.", "Po progu przechodzi jeszcze jedno żądanie i dopiero za nim opada szlaban.", "Porównaj, ile kartek stoi przed szlabanem, a ile przy bazie."],
      en: ["The counter on the post shows how many requests passed with no check and how many may.", "After the threshold one more request passes, and only behind it does the barrier come down.", "Compare how many cards stand at the barrier and how many at the database."],
      when: [[{ at: "guard-lowered" }, { at: "pages-called", ring: "guard" }], { at: "guard-lowered+0.4" }, [{ at: "db-crowd", ring: "guard" }, { at: "db-asked", ring: "guard" }]],
    },
    harms: {
      pl: "Szkoda to kolejka przy bazie i zamówienie, które czeka. Ceną są żądania, które stoją przed szlabanem z otwartym połączeniem. Tutaj i tak wychodzą na tym dobrze: ostatnia strona ma listę po 7,1 s, a bez strażnika po 9,4 s. Gdyby każde zapytanie od razu miało miejsce w bazie, byłoby odwrotnie: 7,1 s i 5,4 s.",
      en: "The harm is the row at the database and an order that waits. The price is the requests that stand at the barrier, each with an open connection. Here they still gain: the last page has the list after 7.1 s, and with no guard after 9.4 s. If each query had a place in the database at once, it would be the other way round: 7.1 s and 5.4 s.",
    },
    setting: { pl: "Kiedy opada szlaban", en: "When the barrier comes down" },
    entities: [pages, counting, app, database],
    links,
    barrier: { ...wave, orders: [4, 7.9], length: 13.6, still: 6.7, totals: ["asked", "halted", "delayed"], legend: ["wants", "count", "order", "tardy"] },
    options: [
      {
        id: "default",
        name: { pl: "Po 1000,\ndomyślnie", en: "After 1000,\nthe default" },
        title: { pl: "Szlaban opada po 1000 żądań", en: "The barrier comes down after 1000 requests" },
        alt: {
          pl: "Sześć stron to za mało, żeby szlaban opadł. Do bazy poszło sześć zapytań, a zamówienie czeka, jak bez strażnika.",
          en: "Six pages are too few for the barrier to come down. Six queries went to the database, and an order waits, as with no guard.",
        },
        barrier: { threshold: 1000 },
      },
      {
        id: "two",
        name: { pl: "Po 2", en: "After 2" },
        title: { pl: "Szlaban opada po 2 żądaniach", en: "The barrier comes down after 2 requests" },
        alt: {
          pl: "Dwa żądania przeszły bez kontroli, a szlaban opadł dopiero za trzecim. Baza dostała więc trzy zapytania, a zamówienie czeka 1,6 s.",
          en: "Two requests passed with no check, and the barrier came down only behind the third. So the database got three queries, and an order waits 1.6 s.",
        },
        barrier: { threshold: 2 },
      },
      {
        id: "twice",
        name: { pl: "Po 2,\n2 strażników", en: "After 2,\n2 guards" },
        title: { pl: "Dwóch strażników i każdy liczy osobno", en: "Two guards, and each one counts by itself" },
        alt: {
          pl: "Każdy strażnik ma tylko trzy strony: dwie przeszły bez kontroli, a szlaban opadł za trzecią. Do bazy poszło znowu sześć zapytań.",
          en: "Each guard has only three pages: two passed with no check, and the barrier came down behind the third. Six queries went to the database again.",
        },
        entities: [pages, twins, app, database],
        barrier: { threshold: 2, guards: 2 },
      },
      {
        id: "first",
        name: { pl: "Od\npierwszego", en: "From\nthe first" },
        title: { pl: "Szlaban opada za pierwszym żądaniem", en: "The barrier comes down behind the first request" },
        alt: {
          pl: "Baza dostała jedno zapytanie i zamówienie weszło od razu. Pięć stron stoi przed szlabanem i trzyma otwarte połączenia.",
          en: "The database got one query, and the order went straight in. Five pages stand at the barrier and keep their connections open.",
        },
        barrier: { still: 5.7 },
      },
    ],
  },
  {
    id: "pages",
    shape: "pages",
    name: { pl: "Czekanie", en: "Waiting" },
    title: { pl: "Czekanie: co dostaje zatrzymana strona", en: "Waiting: what a stopped page gets" },
    hint: { pl: "Kliknij, aby sprawdzić, co dostaje zatrzymana strona.", en: "Click to test what a stopped page gets." },
    label: { pl: "Sprawdź czekanie", en: "Test the waiting" },
    watch: {
      pl: ["Baza dostaje tu zawsze jedno zapytanie. Zobacz, ile stron zostaje bez listy.", "Pasek pod kartką to czas, przez który strażnik każe jej czekać. Znak 503 to żądanie, które odesłał."],
      en: ["The database always gets one query here. See how many pages stay with no list.", "The bar under a card is the time for which the guard makes it wait. The sign 503 is a request that it sent away."],
      when: [{ at: "db-passes.2+1.0", ring: "pages" }, [{ at: "guard-turned+0.3" }, { at: "guard-lowered+0.3" }]],
    },
    harms: {
      pl: "Szkoda to strona bez nowej listy. Ceną są dodatkowe żądania do strażnika albo żądania, które trzyma, a z nimi otwarte połączenia. Porównaj sumy nad sceną.",
      en: "The harm is a page with no new list. The price is more requests to the guard, or requests that it holds, each with an open connection. Compare the totals above the scene.",
    },
    setting: { pl: "Co robi strażnik z resztą", en: "What the guard does with the rest" },
    entities: [waiting, guard, app, database],
    links,
    barrier: { ...wave, orders: [4, 7.9], length: 12.2, still: 5.7, totals: ["knocks", "halted", "empty"], legend: ["wants", "turned", "hold", "broken", "order"] },
    options: [
      {
        id: "refused",
        name: { pl: "503 i strona\nnie wraca", en: "503, page does\nnot return" },
        title: { pl: "Od razu 503, a strona nie wraca", en: "A 503 at once, and the page does not come back" },
        alt: { pl: "Baza liczy listę raz, ale pięć stron dostało 503 i zostało ze starą listą.", en: "The database computes the list once, but five pages got a 503 and are left with the old list." },
        barrier: { hold: 0 },
      },
      {
        id: "again",
        name: { pl: "503 i powrót\npo 1 s", en: "503, back\nafter 1 s" },
        title: { pl: "Od razu 503, a strona wraca po 1 s", en: "A 503 at once, and the page comes back after 1 s" },
        alt: {
          pl: "Wszystkie strony mają nową listę. Wracały jednak całą falą, zawsze 1 s po odmowie, więc strażnik dostał 16 żądań zamiast 6.",
          en: "All pages have the new list. But they came back as a whole wave, each time 1 s after the refusal, so the guard got 16 requests, not 6.",
        },
        barrier: { hold: 0, again: 1, still: 11.5 },
      },
      {
        id: "short",
        name: { pl: "Czeka\ndo 1 s", en: "Waits up\nto 1 s" },
        title: { pl: "Strażnik trzyma żądanie najwyżej 1 s", en: "The guard holds a request for 1 s at most" },
        alt: {
          pl: "Zapytanie trwa 2 s, więc 1 s to za mało. Pięć stron i tak dostało 503, tylko później.",
          en: "The query takes 2 s, so 1 s is too short. Five pages got the 503 anyway, only later.",
        },
        barrier: { hold: 1 },
      },
      {
        id: "long",
        name: { pl: "Czeka\ndo 10 s", en: "Waits up\nto 10 s" },
        title: { pl: "Strażnik trzyma żądanie najwyżej 10 s", en: "The guard holds a request for 10 s at most" },
        alt: {
          pl: "Pięć stron czeka przed szlabanem, a na paskach zostało im jeszcze dużo czasu. Każda dostanie listę, ale przez ten czas trzyma otwarte połączenie.",
          en: "Five pages wait at the barrier, and their bars still have much time. Each will get the list, but until then it keeps a connection open.",
        },
        barrier: { hold: 10 },
      },
    ],
  },
  {
    id: "database",
    shape: "db",
    name: { pl: "Awaria", en: "Failure" },
    title: { pl: "Awaria: gdy pierwsze żądanie nie przynosi listy", en: "Failure: when the first request does not bring the list" },
    hint: { pl: "Kliknij, aby sprawdzić, co się dzieje, gdy pierwsze żądanie zawiedzie.", en: "Click to test what happens when the first request fails." },
    label: { pl: "Sprawdź awarię", en: "Test the failure" },
    watch: {
      pl: ["Psuje się tylko pierwsze zapytanie. Zobacz, czy szlaban idzie w górę, czy przechodzi następna kartka.", "Wnęka w aplikacji mówi, czy reszta ma po co iść."],
      en: ["Only the first query goes wrong. See if the barrier goes up, or if the next card passes.", "The niche in the application says if there is anything for the rest to fetch."],
      when: [[{ at: "guard-chosen" }, { at: "guard-raised" }, { at: "db-passes", ring: "guard" }], [{ at: "app-stored" }, { at: "db-passes", ring: "app" }]],
    },
    harms: {
      pl: "Szkoda to stado, które wraca do bazy. Ceną jest dłuższe czekanie: suma mówi, po ilu sekundach od pytania listę ma ostatnia z pięciu stron. Bez awarii byłoby to 7,1 s, a przy timeoucie 30 s aż 37,1 s, czyli dłużej, niż trwa ta scena. Strony czekają tu bez limitu. Strona, która pytała pierwsza, zostaje bez listy i musi zapytać jeszcze raz.",
      en: "The harm is a herd that comes back to the database. The price is a longer wait: the total says how many seconds after its question the last of five pages has the list. With no failure it would be 7.1 s, and with a timeout of 30 s it is 37.1 s, longer than this scene. The pages wait with no limit here. The page that asked first is left with no list and has to ask again.",
    },
    setting: { pl: "Co spotyka pierwsze zapytanie", en: "What happens to the first query" },
    entities: [pages, guard, app, failing],
    links,
    barrier: { ...wave, orders: [8.2], length: 17.6, totals: ["asked", "delayed", "final"], legend: ["wants", "broken", "hung", "order", "tardy"] },
    options: [
      {
        id: "error",
        name: { pl: "Błąd 500", en: "Error 500" },
        title: { pl: "Aplikacja zwraca błąd 500", en: "The application returns an error 500" },
        alt: {
          pl: "Błąd to też odpowiedź, więc szlaban poszedł w górę przy pustym cache. Pięć stron naraz pyta bazę, a zamówienie czeka.",
          en: "An error is an answer too, so the barrier went up with an empty cache. Five pages ask the database at once, and an order waits.",
        },
        barrier: { fault: "error", still: 11.2 },
      },
      {
        id: "cleanup",
        name: { pl: "Błąd 500\ni Cleanup", en: "Error 500\nand Cleanup" },
        title: { pl: "Błąd 500, a twój kod puszcza następne żądanie (Cleanup)", en: "An error 500, and your code lets the next request pass (Cleanup)" },
        alt: {
          pl: "Szlaban pozostał opuszczony i przeszła tylko następna kartka. Baza liczy listę drugi raz, a zamówienie weszło od razu.",
          en: "The barrier stayed down, and only the next card passed. The database computes the list a second time, and the order went straight in.",
        },
        barrier: { fault: "error", cleanup: true, still: 9.9 },
      },
      {
        id: "lease",
        name: { pl: "Zawiesza się,\ntimeout 30 s", en: "It hangs,\ntimeout 30 s" },
        title: { pl: "Zapytanie wisi, a strażnik czeka domyślne 30 s", en: "The query hangs, and the guard waits for the default 30 s" },
        alt: {
          pl: "Strażnik nadal czeka na pierwszą kartkę. Pięć stron stoi przed szlabanem, choć drugie miejsce w bazie jest wolne.",
          en: "The guard still waits for the first card. Five pages stand at the barrier, although the second place in the database is free.",
        },
        barrier: { fault: "hang", timeout: 30, still: 12.3, legend: ["wants", "patience", "hung", "order"] },
      },
      {
        id: "hangs",
        name: { pl: "Zawiesza się,\ntimeout 5 s", en: "It hangs,\ntimeout 5 s" },
        title: { pl: "Zapytanie wisi, a strażnik czeka 5 s", en: "The query hangs, and the guard waits for 5 s" },
        alt: {
          pl: "Po 5 s strażnik przepuścił następną kartkę. Pierwsze zapytanie nadal wisi i zajmuje miejsce w bazie.",
          en: "After 5 s the guard let the next card pass. The first query still hangs and holds its place in the database.",
        },
        barrier: { fault: "hang", timeout: 5, still: 12.15, legend: ["wants", "patience", "hung", "broken", "order"] },
      },
    ],
  },
];

function hand({ id }, test) {
  const other = tests.find(({ shape }) => shape === id);
  return other && other !== test ? { set: { test: other.id }, hint: other.hint, label: other.label } : undefined;
}

export const lab = {
  controls: [
    { id: "test", kind: "segments", start: "guard", name: { pl: "Sprawdź", en: "Test" }, title: { pl: "Co sprawdzasz", en: "What you test" }, options: tests },
    ...tests.map(({ id, setting, options }) => ({ id, kind: "segments", of: "test", start: options[0].id, title: setting, options })),
  ],
  step(values) {
    const test = tests.find(({ id }) => id === values.test);
    const option = test.options.find(({ id }) => id === values[test.id]);
    return {
      chapter: "experiment",
      title: { pl: "Kiedy strażnik pomaga?", en: "When does the guard help?" },
      lead: option.title,
      body: {
        pl: ["Wybierz test, a potem sprawdź po kolei jego ustawienia. Wiadomość, strony i baza są zawsze takie same, więc o różnicy decyduje tylko ustawienie.", test.harms.pl],
        en: ["Choose a test, then try its settings one by one. The message, the pages and the database are always the same, so only the setting makes the difference.", test.harms.en],
      },
      watch: test.watch,
      note: "lab",
      alt: option.alt,
      scene: {
        entities: (option.entities ?? test.entities).map((entity) => ({ ...entity, hand: hand(entity, test), tested: entity.id === test.shape })),
        links,
        barrier: { ...test.barrier, ...option.barrier },
      },
    };
  },
};

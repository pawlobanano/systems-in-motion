const buyers = {
  id: "buyers",
  kind: "clients",
  rail: 4,
  label: { pl: "kupujący", en: "buyers" },
  about: { pl: "oglądają listę bestsellerów i składają zamówienia", en: "look at the list of bestsellers and place orders" },
  rows: ["unserved"],
};
const apps = { ...buyers, about: { pl: "ich aplikacje śledzą status zamówienia, każda innego", en: "their apps follow the status of an order, each a different one" } };
const cache = {
  id: "cache",
  kind: "cache",
  label: "cache",
  about: { pl: "trzyma gotową listę „Bestsellery dziś” przez ustalony czas", en: "keeps the finished list “Bestsellers today” for a set time" },
  rows: ["kept"],
};
const timed = { ...cache, bar: true, rows: ["kept", "lives"] };
const guarded = { ...timed, ledge: true, rows: ["kept", "lives", "queued"] };
const database = {
  id: "db",
  kind: "db",
  bays: 2,
  label: { pl: "baza danych", en: "database" },
  mute: "restart",
  about: { pl: "wykonuje naraz dwa zapytania, a następne czekają przed nią", en: "runs two queries at a time, and the next ones wait in front of it" },
  rows: ["taken", "before"],
};
const links = [
  { id: "buyers-cache", from: "buyers", to: "cache" },
  { id: "cache-db", from: "cache", to: "db" },
  { id: "buyers-db", from: "buyers", to: "db" },
];

const day = { lists: [1, 2, 3, 4, 5, 6, 8.2], orders: [1.4, 7.6], fresh: 2.6 };

const roomy = { ...database, bays: 4, about: { pl: "wykonuje naraz cztery zapytania, a następne czekają przed nią", en: "runs four queries at a time, and the next ones wait in front of it" } };

const back = (spread) => [{ t: 1, spread, seed: 1139 }];

const tests = [
  {
    id: "cache",
    pair: ["step", "single"],
    shape: "cache",
    name: { pl: "Stado", en: "Herd" },
    title: { pl: "Stado: co je zmniejsza, a co nie", en: "Herd: what makes it smaller and what does not" },
    hint: { pl: "Kliknij, aby sprawdzić, co zmniejsza stado.", en: "Click to test what makes the herd smaller." },
    label: { pl: "Sprawdź stado", en: "Test the herd" },
    watch: {
      pl: ["Policz kartki, które idą do bazy, gdy cache jest pusty.", "Znak = to powtórzona praca: nowa lista leży już w cache. Czerwony znak to zamówienie, które czeka ponad sekundę."],
      en: ["Count the cards that go to the database while the cache is empty.", "The sign = is repeated work: the new list is already in the cache. A red sign is an order that waits over a second."],
      when: [[{ at: "db-equal.3" }, { at: "cache-joins.3" }], { at: "cache-useless" }],
    },
    setting: { pl: "Co się zmienia", en: "What changes" },
    entities: [buyers, timed, database],
    herd: { lists: [1, 2, 3, 4, 5, 6, 7, 8, 9], orders: [1.4, 5.6, 7.6, 9.6], fresh: 2.6, length: 15, totals: ["asked", "delayed"], legend: ["ask", "life", "same", "order", "tardy"] },
    options: [
      {
        id: "step",
        name: { pl: "Punkt\nwyjścia", en: "Starting\npoint" },
        title: { pl: "Zapytanie 3 s, dwa miejsca w bazie", en: "A query of 3 s, two places in the database" },
        alt: { pl: "Baza liczy tę samą listę cztery razy, a dwa zamówienia czekają ponad sekundę.", en: "The database computes the same list four times, and two orders wait over a second." },
        herd: { still: 8.85 },
      },
      {
        id: "longer",
        name: { pl: "Lista żyje\n2 s dłużej", en: "List lives\n2 s longer" },
        title: { pl: "Lista żyje 12 s, a nie 10 s", en: "The list lives for 12 s, not 10 s" },
        alt: {
          pl: "Lista wygasła 2 s później, a zapytań jest nadal cztery. Stado wraca rzadziej, ale nie jest mniejsze.",
          en: "The list expired 2 s later, and there are still four queries. The herd comes back less often, but it is not smaller.",
        },
        herd: { fresh: 4.6, life: 12, still: 10.85 },
      },
      {
        id: "single",
        name: { pl: "Jeden\npyta", en: "One\nasks" },
        title: { pl: "Pyta jeden, reszta czeka przy cache", en: "One asks, the others wait at the cache" },
        alt: {
          pl: "Jest jedno zapytanie, więc zamówienie przeszło przez bazę bez czekania. Trzy inne żądania stoją przy cache i dostaną ten sam wynik.",
          en: "There is one query, so the order went through the database with no wait. Three other requests stand at the cache and will get the same result.",
        },
        entities: [buyers, guarded, database],
        herd: { rule: "one", still: 6.3 },
      },
      {
        id: "places",
        name: { pl: "4 miejsca\nw bazie", en: "4 places in\nthe database" },
        title: { pl: "Baza wykonuje naraz cztery zapytania", en: "The database runs four queries at a time" },
        alt: { pl: "Zamówienia nie czekają, ale baza nadal liczy tę samą listę cztery razy.", en: "The orders do not wait, but the database still computes the same list four times." },
        entities: [buyers, timed, roomy],
        herd: { still: 6.1 },
      },
    ],
  },
  {
    id: "database",
    pair: ["free", "one"],
    shape: "db",
    name: { pl: "Zawieszenie", en: "Hang" },
    title: { pl: "Zawieszenie: gdy to jedno zapytanie nie wraca", en: "Hang: when that one query does not come back" },
    hint: { pl: "Kliknij, aby sprawdzić, co robić, gdy zapytanie zawiśnie.", en: "Click to test what to do when the query hangs." },
    label: { pl: "Sprawdź zawieszenie", en: "Test the hang" },
    watch: {
      pl: ["Cache jest pusty, a pierwsze zapytanie wisi przez 12 s. Zobacz, jak długo inni stoją przy cache.", "Policz, ile kartek idzie do bazy po 5 s. Czerwony czas znaczy, że nowa lista przyszła dopiero z zawieszonego zapytania."],
      en: ["The cache is empty, and the first query hangs for 12 s. See how long the others stand at the cache.", "Count how many cards go to the database after 5 s. A red time means that the new list came only from the query that hung."],
      when: [{ at: "db-hangs", ring: "cache" }, [{ at: "db-equal.3" }, { at: "db-equal" }, { at: "db-asked.2" }, { at: "cache-stored" }]],
    },
    setting: { pl: "Co się dzieje po 5 s", en: "What happens after 5 s" },
    entities: [buyers, guarded, { ...database, stuck: { pl: "zapytanie wisi", en: "query hangs" } }],
    herd: { lists: [1, 2, 3, 4], orders: [7.6, 10.6], rule: "one", hang: 12, length: 18.6, totals: ["asked", "delayed", "renewed"], legend: ["ask", "life", "hung", "expired", "same", "order", "tardy"] },
    options: [
      {
        id: "free",
        name: { pl: "Nikt\nnie pyta", en: "Nobody\nasks" },
        title: { pl: "Czekanie bez limitu", en: "A wait with no limit" },
        alt: {
          pl: "Wszyscy czekają na jedno zawieszone zapytanie. Nowa lista przyjdzie dopiero 12,8 s po jego wysłaniu.",
          en: "Everyone waits for one query that hangs. The new list comes only 12.8 s after it was sent.",
        },
        herd: { still: 9.6 },
      },
      {
        id: "all",
        name: { pl: "Pytają\nwszyscy", en: "All of\nthem ask" },
        title: { pl: "Kto czeka 5 s, pyta bazę sam", en: "After 5 s each one asks on its own" },
        alt: {
          pl: "Stado wróciło: cztery zapytania, a zamówienie czeka 3,4 s. Kto pyta po 5 s, dostaje odpowiedź tylko dla siebie, jak w nginx z samym limitem proxy_cache_lock_timeout.",
          en: "The herd is back: four queries, and an order waits 3.4 s. Buyers who ask after 5 s get answers only for themselves, as in nginx with proxy_cache_lock_timeout alone.",
        },
        herd: { limit: 5, then: "all", still: 12.4 },
      },
      {
        id: "one",
        name: { pl: "Pyta jeszcze\njeden", en: "One more\nasks" },
        title: { pl: "Po 5 s pyta jeszcze jeden", en: "After 5 s one more asks" },
        alt: {
          pl: "Drugie zapytanie przyniesie listę 8,8 s po pierwszym. Pierwsze jednak nadal wisi, więc oba miejsca są zajęte i zamówienie czeka 1,8 s.",
          en: "The second query will bring the list 8.8 s after the first one was sent. But the first still hangs, so both places are taken, and an order waits 1.8 s.",
        },
        herd: { limit: 5, still: 9.2 },
      },
      {
        id: "stop",
        name: { pl: "Baza\nprzerywa", en: "Database\nstops it" },
        title: { pl: "Timeout 5 s w bazie", en: "A timeout of 5 s in the database" },
        alt: {
          pl: "Baza przerwała zapytanie i zwolniła miejsce, więc zamówienia nie czekają. Sklep pyta jeszcze raz i lista będzie po 9,6 s. Bez tego wszyscy dostaliby błąd.",
          en: "The database stopped the query, so orders do not wait. The shop asks once more, and the list comes after 9.6 s. Without that, all would get an error.",
        },
        herd: { stop: 5, still: 6.9 },
      },
    ],
  },
  {
    id: "buyers",
    pair: ["same", "wide"],
    shape: "buyers",
    name: { pl: "Powroty", en: "Returns" },
    title: { pl: "Powroty: ile musi wynosić rozrzut", en: "Returns: how large the spread must be" },
    hint: { pl: "Kliknij, aby sprawdzić powroty aplikacji.", en: "Click to test the returns of the apps." },
    label: { pl: "Sprawdź powroty", en: "Test the returns" },
    watch: {
      pl: ["Porównaj długość pasków pod kartkami, a potem kolejkę przed bazą.", "Praca to 3 s: cztery pytania po 1,5 s na dwóch miejscach."],
      en: ["Compare the bars under the cards, and then the row in front of the database.", "The work is 3 s: four requests of 1.5 s on two places."],
      when: [{ at: "db-returns+0.3", ring: "buyers" }, null],
    },
    setting: { pl: "Ile czeka każda aplikacja", en: "How long each app waits" },
    entities: [apps, cache, database],
    herd: { fresh: 20, orders: [4.2, 6.2], length: 12, totals: ["last", "delayed"], legend: ["mine", "wait", "order", "tardy"] },
    options: [
      {
        id: "same",
        name: { pl: "Równo\n2 s", en: "Equal\n2 s" },
        title: { pl: "Każda czeka 2 s", en: "Each waits 2 s" },
        alt: { pl: "Cztery pytania przyszły naraz, a zamówienie czeka 2,4 s.", en: "Four requests came at once, and an order waits 2.4 s." },
        herd: { breaks: back(0), still: 6.4 },
      },
      {
        id: "later",
        name: { pl: "Równo\n4 s", en: "Equal\n4 s" },
        title: { pl: "Każda czeka 4 s", en: "Each waits 4 s" },
        alt: { pl: "Ta sama fala, tylko 2 s później. Zamówienie znowu czeka 2,4 s.", en: "The same wave, only 2 s later. An order waits 2.4 s again." },
        herd: { breaks: back(0), base: 4, still: 8.2 },
      },
      {
        id: "short",
        name: { pl: "2 s plus\nlosowe 0–1 s", en: "2 s plus\nrandom 0–1 s" },
        title: { pl: "Każda czeka 2 s i losowo do 1 s", en: "Each waits 2 s plus a random 0–1 s" },
        alt: { pl: "Rozrzut jest krótszy niż praca, więc kolejka została. Zamówienie czeka 1,2 s.", en: "The spread is shorter than the work, so the row is still there. An order waits 1.2 s." },
        herd: { breaks: back(1), still: 5.38 },
      },
      {
        id: "wide",
        name: { pl: "2 s plus\nlosowe 0–5 s", en: "2 s plus\nrandom 0–5 s" },
        title: { pl: "Każda czeka 2 s i losowo do 5 s", en: "Each waits 2 s plus a random 0–5 s" },
        alt: {
          pl: "Pytania przychodzą po kolei, więc zamówienia czekają najwyżej 0,4 s. Ostatnia odpowiedź będzie jednak dopiero 8,3 s po awarii.",
          en: "The requests come one after another, so orders wait 0.4 s at most. But the last answer will come only 8.3 s after the failure.",
        },
        herd: { breaks: back(5), still: 4.4 },
      },
    ],
  },
];

function hand({ id }, test) {
  const other = tests.find(({ shape }) => shape === id);
  return other !== test ? { set: { test: other.id }, hint: other.hint, label: other.label } : undefined;
}

const lab = {
  controls: [
    { id: "test", kind: "segments", start: "cache", name: { pl: "Sprawdź", en: "Test" }, title: { pl: "Co sprawdzasz", en: "What you test" }, options: tests },
    ...tests.map(({ id, setting, options }) => ({ id, kind: "segments", of: "test", start: options[0].id, title: setting, options })),
  ],
  step(values) {
    const test = tests.find(({ id }) => id === values.test);
    const option = test.options.find(({ id }) => id === values[test.id]);
    return {
      chapter: "experiment",
      title: { pl: "Co pomaga na stado?", en: "What helps with a herd?" },
      lead: option.title,
      body: {
        pl: ["Wybierz test, a potem sprawdź po kolei jego ustawienia. W jednym teście ruch jest zawsze taki sam, więc o różnicy decyduje tylko ustawienie. Włącz pauzę i wybierz ustawienie, a od razu zobaczysz jego wynik."],
        en: ["Choose a test, then try its settings one by one. Inside a test the traffic is always the same, so only the setting makes the difference. Pause, then choose a setting, and you see its result at once."],
      },
      watch: test.watch,
      note: "testing",
      alt: option.alt,
      scene: {
        entities: (option.entities ?? test.entities).map((entity) => ({ ...entity, hand: hand(entity, test), tested: entity.id === test.shape })),
        links,
        herd: { ...test.herd, ...option.herd },
      },
    };
  },
};

export default {
  id: "thundering-herd",
  lab,
  names: {
    buyers: { pl: "kupując\\p{L}+|aplikacj\\p{L}+", en: "buyers?|apps" },
    cache: { pl: "cache", en: "cache" },
    db: { pl: "baz[aąeęyo]|bazie", en: "database" },
  },
  title: "The thundering herd problem",
  trouble: { pl: "Jedna wygasła lista zalewa bazę.", en: "One expired list floods the database." },
  summary: {
    pl: "Jak jedna wygasła lista uruchamia to samo zapytanie wiele razy i dlaczego klienci nie powinni wracać naraz.",
    en: "How one expired list starts the same query many times, and why clients should not return all at once.",
  },
  words: "single-flight, TTL, stale-while-revalidate, przeciążenie, ponawianie, ponowienie, retry",
  minutes: 13,
  level: { pl: "Średni", en: "Intermediate" },
  steps: [
    {
      short: { pl: "Stado", en: "Herd" },
      chapter: "problem",
      title: { pl: "Lista wygasa i każdy pyta bazę o to samo", en: "The list expires, and everyone asks the database for the same thing" },
      body: {
        pl: [
          "Strona główna sklepu pokazuje „Bestsellery dziś”, jedną listę dla wszystkich. Baza długo układa ją z zamówień całego dnia, dlatego gotowa lista leży w cache. Wygasa po ustalonym czasie (time to live).",
          "Kupujących nie przybywa. Dopóki cache nie dostanie nowej listy, każde żądanie o nią wysyła do bazy to samo zapytanie. Żądanie przychodzi tu co sekundę, a nowa lista jest gotowa po około 4 s, więc zapytań jest 4. Ta baza wykonuje naraz tylko dwa, więc nowe zamówienie czeka. To thundering herd, a przy cache także cache stampede.",
        ],
        en: [
          "The home page of the shop shows “Bestsellers today”, one list for everyone. The database takes a long time to build it from all orders of the day, so the finished list stays in a cache. It expires after a set time (time to live).",
          "The number of buyers does not grow. But until the cache gets a new list, each request for it sends the same query to the database. Here one request comes each second, and the new list takes about 4 s, so 4 queries start. This database runs only two at a time, so a new order waits. This is a thundering herd, and for a cache also a cache stampede.",
        ],
      },
      takeaway: {
        pl: "Gdy popularny wpis znika z cache, baza liczy jedną odpowiedź wiele razy. Inne zapytania mogą przez to czekać.",
        en: "When a popular entry leaves the cache, the database computes one answer many times. Other queries may have to wait.",
      },
      watch: {
        pl: [
          "Kartka z „?” i pustym podium to zapytanie o listę: wszystkie są takie same. W bazie jej podium się zapełnia.",
          "Pasek pod listą to czas jej życia. Gdy się kończy, lista znika.",
          "Znak = pojawia się, gdy nowa lista leży już w cache. Baza i tak liczy to samo do końca.",
          "Krążek z koszykiem to nowe zamówienie. Nie potrzebuje listy, a mimo to czeka przed bazą.",
        ],
        en: [
          "A card with “?” and an empty podium is a query for the list: they are all the same. In the database, its podium fills up.",
          "The bar under the list is its time to live. When it ends, the list goes.",
          "The sign = comes when the new list is already in the cache. The database still computes the same thing to the end.",
          "A disc with a cart is a new order. It does not need the list, and still it waits in front of the database.",
        ],
        when: [{ at: "db-asked" }, { at: "db-passes+0.8", ring: "cache" }, { at: "cache-useless" }, { at: "db-delayed" }],
      },
      proof: [
        {
          claim: {
            pl: "AWS nazywa tak sytuację, w której wiele procesów naraz nie znajduje w cache jednego klucza i każdy wysyła do bazy to samo zapytanie.",
            en: "AWS uses this name when many processes miss one cache key at the same time, and each sends the same query to the database.",
          },
          quote: "Also known as dog piling, the thundering herd effect is what happens when many different application processes simultaneously request a cache key, get a cache miss, and then each hits the same database query in parallel.",
          source: 1,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "W przykładzie Fastly 50 żądań na sekundę i 500 ms czekania na odpowiedź dają 25 takich samych żądań naraz.",
            en: "In Fastly's example, 50 requests a second and 500 ms for the answer give 25 equal requests at the same time.",
          },
          quote: "for an object requested 50 times per second, with a 500ms fetch latency, the origin would be processing 25 concurrent requests for the same object before Fastly had the opportunity to store it in cache.",
          source: 0,
          part: 1,
        },
        {
          claim: {
            pl: "Gdy popularny wpis wygasa, serwer za cache może dostać nagłą falę żądań. Fastly nazywa to cache stampede.",
            en: "When a popular entry expires, the server behind the cache can get a sudden wave of requests. Fastly calls it a cache stampede.",
          },
          quote: "the moment it expires or is evicted the origin server will receive a sudden deluge of requests and become overloaded. This kind of effect is often called a cache stampede problem.",
          source: 0,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Zapytanie o ranking, które przegląda duży zbiór danych, może mocno obciążyć bazę.",
            en: "A query for a ranking that reads a large dataset can put a significant load on the database.",
          },
          quote: "If the query involved is a top 10 query that requires ranking a large dataset, the impact can be a significant hit.",
          source: 1,
          part: 0,
        },
      ],
      note: "expiry",
      alt: {
        pl: "Nowa lista leży już w cache, a baza liczy ją jeszcze dwa razy. Zamówienie czeka, aż zwolni się miejsce.",
        en: "The new list is already in the cache, but the database still computes it twice. An order waits for a free place.",
      },
      scene: {
        entities: [buyers, timed, database],
        links,
        herd: { ...day, length: 12.6, still: 8.9, totals: ["asked", "stood", "delayed"], legend: ["ask", "life", "same", "order", "tardy"] },
      },
    },
    {
      short: { pl: "Jeden pyta", en: "One asks" },
      chapter: "solution",
      title: { pl: "Pyta jeden, reszta czeka na jego odpowiedź", en: "One asks, the others wait for that answer" },
      body: {
        pl: [
          "Wszyscy potrzebują tej samej listy, więc wystarczy jedno zapytanie. Wysyła je pierwsze żądanie, które nie znajdzie listy. Następne czekają przy cache i dostają ten sam wynik. Ta reguła to request coalescing. Pilnuje jej serwer cache, na przykład Varnish. Przy Redisie robi to kod sklepu albo program przed sklepem.",
          "Ceną jest wspólne czekanie. Jeśli to jedno zapytanie zwróci błąd, mogą go dostać wszyscy, a jeśli zawiśnie, wszyscy czekają. Dlatego zapytanie potrzebuje timeoutu, a czekanie limitu. Gdy limit minie, pyta jeszcze jedno żądanie. Gdyby zapytały wszystkie, stado by wróciło.",
        ],
        en: [
          "Everyone needs the same list, so one query is enough. The first request that does not find the list sends it. The next ones wait at the cache and get the same result. This rule is called request coalescing. A cache server such as Varnish keeps it. When the list is in Redis, the code of the shop does this, or a separate program in front of the shop.",
          "The price is a shared wait. If that one query returns an error, everyone can get it, and if it hangs, everyone waits. So the query needs a timeout, and the wait needs a limit. When the limit passes, one more request asks. If all of them asked, the herd would be back.",
        ],
      },
      takeaway: {
        pl: "Gdy wszyscy potrzebują tej samej odpowiedzi, wystarczy jedno zapytanie. Ceną jest wspólne czekanie, które musi mieć limit.",
        en: "When everyone needs the same answer, one query is enough. The price is a shared wait, and it must have a limit.",
      },
      watch: {
        pl: [
          "Do bazy idzie tylko pierwsza kartka. Trzy następne stają przy cache i nadal mają znak „?”.",
          "Gdy lista wraca, wszystkie cztery żądania dostają ją w jednej chwili.",
          "W bazie cały czas jest wolne miejsce, więc zamówienie wchodzi od razu.",
        ],
        en: [
          "Only the first card goes to the database. The next three stop at the cache and still have their “?”.",
          "When the list comes back, all four requests get it at one moment.",
          "The database has a free place all the time, so the order goes straight in.",
        ],
        when: [{ at: "cache-joins.3" }, { at: "cache-stored+0.2" }, { at: "cache-stored+0.7", ring: "db" }],
      },
      proof: [
        {
          claim: {
            pl: "Request coalescing: serwery albo zewnętrzny cache pilnują, żeby o brakującą wartość pytało tylko jedno żądanie.",
            en: "Request coalescing: the servers or an external cache make sure that only one request is out for a missing value.",
          },
          quote: "To remedy this issue we use request coalescing, where the servers or external cache ensure that only one pending request is out for uncached resources.",
          source: 2,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Varnish domyślnie łączy równoczesne żądania o ten sam obiekt, jeśli wolno go trzymać w cache. Trwa jedno pobranie, a reszta czeka na wynik.",
            en: "Varnish joins concurrent requests for the same object by default, if it may be cached. One fetch runs, and the others wait for the result.",
          },
          quote: "Concurrent backend requests for the same object are coalesced – only one fetch is executed at a time, and the other pending fetches wait for the result",
          source: 3,
          part: 0,
        },
        {
          claim: {
            pl: "W bibliotece singleflight dla Go kolejne wywołania czekają na pierwsze i dostają ten sam wynik.",
            en: "In the Go library singleflight, the next callers wait for the first call and get the same results.",
          },
          quote: "If a duplicate comes in, the duplicate caller waits for the original to complete and receives the same results.",
          source: 5,
          part: ["takeaway", 0, 1],
        },
        {
          claim: {
            pl: "Gdy żądanie, które ma wypełnić cache, trwa zbyt długo, nginx może przepuścić jeszcze jedno (ustawienie proxy_cache_lock_age).",
            en: "When the request that should fill the cache takes too long, nginx may let one more through (the setting proxy_cache_lock_age).",
          },
          quote: "If the last request passed to the proxied server for populating a new cache element has not completed for the specified time, one more request may be passed to the proxied server.",
          source: 4,
          part: ["takeaway", 1],
        },
      ],
      note: "one",
      alt: {
        pl: "W bazie działa jedno zapytanie, a trzy takie same żądania czekają przy cache. Drugie miejsce w bazie jest wolne.",
        en: "One query runs in the database, and three equal requests wait at the cache. The second place in the database is free.",
      },
      scene: {
        entities: [buyers, guarded, database],
        links,
        herd: { ...day, rule: "one", length: 10.6, still: 6.3, totals: ["asked", "stood", "delayed"], legend: ["ask", "life", "order"] },
      },
    },
    {
      short: { pl: "Stara lista", en: "Old list" },
      chapter: "solution",
      title: { pl: "Stara lista od razu, nowa w tle", en: "The old list at once, the new one in the background" },
      body: {
        pl: [
          "Ranking sprzed chwili nikomu nie szkodzi, więc cache nie musi od razu wyrzucać starej listy. Po terminie nadal ją podaje, a w tle idzie do bazy jedno zapytanie o nową. Jest jedno, bo reguła z kroku 2 dalej działa. Ta technika to stale-while-revalidate.",
          "Starą listę wolno jednak podawać tylko przez pewien czas, tutaj 10 s po terminie. Jeśli nowa nie zdąży, żądania znowu czekają. Pusty cache, na przykład po restarcie, nie ma nawet starej listy. Ostatnią sztukę zawsze sprawdź w bazie, zanim ją sprzedasz.",
        ],
        en: [
          "A ranking from a moment ago harms nobody, so the cache does not have to throw the old list away at once. After its time it still serves this list, and one query for a new one goes to the database in the background. There is only one, because the rule of step 2 still works. This technique is stale-while-revalidate.",
          "But the old list may be served only for a limited time, here 10 s after it expires. If the new one is late, requests wait again. An empty cache, for example after a restart, does not even have an old list. Always check the last piece in the database before you sell it.",
        ],
      },
      takeaway: {
        pl: "Jeśli odpowiedź może być przez chwilę nieaktualna, podaj starą od razu, a nową pobierz w tle. Jak długo wolno, zależy od danych.",
        en: "If an answer may be old for a moment, serve it at once and refresh it in the background. For how long depends on the data.",
      },
      watch: {
        pl: [
          "Gdy kończy się czas listy, lista zostaje. Szarzeje i gaśnie nad nią światło.",
          "Kreskowana część paska to czas, przez który wolno ją jeszcze podawać.",
          "Kupujący dostają starą listę bez czekania, a do bazy idzie tylko jedna kartka.",
          "Porównaj tę samą chwilę z krokiem 2: przy cache nikt nie stoi.",
        ],
        en: [
          "When the time of the list ends, the list stays. It turns grey, and the light over it goes out.",
          "The hatched part of the bar is the time for which it may still be served.",
          "Buyers get the old list with no wait, and only one card goes to the database.",
          "Compare the same moment with step 2: nobody stands at the cache.",
        ],
        when: [{ at: "cache-aged" }, { at: "db-asked", ring: "cache" }, { at: "buyers-older.2" }, { at: "buyers-older.3", ring: "cache" }],
      },
      proof: [
        {
          claim: {
            pl: "Varnish domyślnie jeszcze przez 10 s po terminie podaje starą odpowiedź, a nową pobiera w tle.",
            en: "By default, Varnish serves the old response for 10 s after its time and fetches the new one in the background.",
          },
          quote: "By setting a grace time for cached objects (default 10 seconds), you allow Varnish to serve stale content while waiting for coalesced fetches, which are run asynchronously while the stale response is sent to the client.",
          source: 3,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "W przykładzie z RFC odpowiedź jest świeża przez 600 s. Przez następne 30 s cache może podawać starą i sprawdzać nową w tle.",
            en: "In the example of the RFC, a response is fresh for 600 s. For 30 s more, the cache may serve it stale while it checks for a new one.",
          },
          quote: "indicates that it is fresh for 600 seconds, and it may continue to be served stale for up to an additional 30 seconds while an asynchronous validation is attempted.",
          source: 6,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Gdy ten czas minie bez nowej odpowiedzi, następne żądanie czeka jak zwykle.",
            en: "When this time ends with no new response, the next request waits as usual.",
          },
          quote: "function will cease to operate, and the cached response will be \"truly\" stale (i.e., the next request will block and be handled normally).",
          source: 6,
          part: 1,
        },
        {
          claim: {
            pl: "Serwer, który dopiero dołącza i ma pusty cache lokalny, też może wywołać stado.",
            en: "A server that has just joined with an empty local cache can cause a herd too.",
          },
          quote: "This can also occur when a server comes up and joins the fleet with an empty local cache.",
          source: 2,
          part: 1,
        },
        {
          claim: {
            pl: "Nieaktualny stan magazynu może sprawić, że sklep sprzeda więcej sztuk, niż ma. Dlatego AWS zaleca dla niego bardzo krótki czas życia i usuwanie wpisu przy każdym zakupie.",
            en: "An old stock count can make a shop sell more than it has. So AWS recommends a very short time to live for it, and removing the entry at each purchase.",
          },
          quote: "Stale inventory can cause overselling. Very short TTL ensures counts refresh frequently. Explicit invalidation on purchase for immediate accuracy.",
          source: 7,
          part: ["takeaway", 1],
        },
      ],
      note: "stale",
      alt: {
        pl: "Lista z 12:00 jest już po terminie, ale kupujący dostają ją od razu. Baza liczy w tle nową, a przy cache nikt nie czeka.",
        en: "The list from 12:00 is past its time, but buyers get it at once. The database computes a new one in the background, and nobody waits at the cache.",
      },
      scene: {
        entities: [buyers, guarded, database],
        links,
        herd: { ...day, rule: "one", old: 10, length: 10.6, still: 6.3, totals: ["asked", "stood", "stale"], legend: ["ask", "life", "stale", "spare", "order"] },
      },
    },
    {
      short: { pl: "Powroty", en: "Returns" },
      chapter: "solution",
      title: { pl: "Gdy każdy pyta o co innego, rozłóż powroty w czasie", en: "When each one asks for something different, spread the returns in time" },
      body: {
        pl: [
          "Thundering herd powstaje też bez cache. Cztery aplikacje śledzą status zamówienia, każda innego, więc jedna odpowiedź nie wystarczy dla wszystkich. Baza uruchamia się ponownie i wszystkie naraz dostają błąd. Gdy każda czeka tyle samo, wracają jedną falą, a nowe zamówienie staje za nimi.",
          "Coraz dłuższe czekanie po każdym błędzie (exponential backoff) tylko przesuwa tę falę, jeśli jest równe dla wszystkich. Pomaga losowy dodatek, czyli jitter: pytania przychodzą po kolei. Rozrzut musi być wyraźnie dłuższy niż praca. Tutaj baza obsługuje falę w 3 s, a rozrzut to 5 s.",
        ],
        en: [
          "A thundering herd also happens with no cache. Four apps follow the status of an order, each a different one, so one answer is not enough for all. The database restarts, and they all get an error at once. When each waits the same time, they come back in one wave, and a new order stands behind them.",
          "A wait that only grows after each failure (exponential backoff) just moves this wave if everyone waits the same time. A random extra helps, called jitter: the requests then come one after another. The spread must be clearly longer than the work. Here the database serves the wave in 3 s, and the spread is 5 s.",
        ],
      },
      takeaway: {
        pl: "Gdy wszyscy potrzebują tej samej odpowiedzi, niech zapyta jeden. Gdy każdy potrzebuje własnej, rozłóż powroty w czasie.",
        en: "When everyone needs the same answer, let one ask. When each one needs its own, spread the returns in time.",
      },
      watch: {
        pl: [
          "Każda kartka ma inny numer. Nikt nie może zapytać za innych.",
          "Paski pod kartkami to czas do następnego pytania. Najpierw wszystkie są równe i kończą się naraz.",
          "Potem ta sama awaria zdarza się drugi raz, a każdy pasek ma inną długość. Kartki idą po kolei i zamówienie nie czeka.",
          "Cena: ostatnia odpowiedź jest gotowa 8,3 s po awarii, a nie 5,6 s.",
        ],
        en: [
          "Each card has a different number. Nobody can ask for the others.",
          "The bars under the cards are the time to the next request. First they are all equal and end together.",
          "Then the same failure happens a second time, and each bar has a different length. The cards go one after another, and the order does not wait.",
          "The price: the last answer is ready 8.3 s after the failure, not 5.6 s.",
        ],
        when: [{ at: "db-wave" }, { at: "db-restarts+1", ring: "buyers" }, { at: "db-returns.2+0.3", ring: "buyers" }, { at: "single-14+1.6", ring: "db" }],
      },
      proof: [
        {
          claim: {
            pl: "We wrześniu 2025 r. Cloudflare zrestartował usługę, a panele wszystkich użytkowników naraz zaczęły się ponownie uwierzytelniać. API znowu przestało działać stabilnie.",
            en: "In September 2025 Cloudflare restarted a service, and the dashboards of all users began to authenticate again at once. The API became unstable again.",
          },
          quote: "When we restarted the Tenant Service, everyone’s dashboard began to re-authenticate with the API. This caused the API to become unstable again causing issues with everyone’s dashboard. This pattern is a common one often referred to as a Thundering Herd.",
          source: 8,
          part: 0,
        },
        {
          claim: {
            pl: "Odpowiedź dla jednego użytkownika nie obsłuży reszty: każde czekające żądanie musi pójść dalej osobno.",
            en: "An answer for one user cannot serve the rest: each waiting request must go on by itself.",
          },
          quote: "each of the queued requests must then be sent to the backend independently.",
          source: 0,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Wywołania, które czekają tyle samo, wracają razem i znowu przeciążają usługę. Jitter dodaje losową część i rozkłada je w czasie.",
            en: "Calls that wait the same time come back together and overload the service again. Jitter adds a random part and spreads them in time.",
          },
          quote: "If all the failed calls back off to the same time, they cause contention or overload again when they are retried. Our solution is jitter. Jitter adds some amount of randomness to the backoff to spread the retries around in time.",
          source: 9,
          part: ["takeaway", 0, 1],
        },
      ],
      note: "returns",
      alt: {
        pl: "Każda aplikacja czeka inny, losowy czas, więc nowe zamówienie wchodzi od razu. Przy równym czekaniu stało 2,2 s za czterema pytaniami.",
        en: "Each app waits a different, random time, so a new order goes straight in. With equal waits it stood 2.2 s behind four requests.",
      },
      scene: {
        entities: [apps, cache, database],
        links,
        herd: {
          fresh: 20,
          breaks: [{ t: 1 }, { t: 8.4, spread: 5, seed: 1139 }],
          orders: [4.4, 11.8],
          half: 8.4,
          length: 18.4,
          still: 11.85,
          totals: ["own", "delayed"],
          legend: ["mine", "wait", "order", "tardy"],
        },
      },
    },
  ],
  checked: "2026-12-26",
  sources: [
    { title: "Fastly: Request collapsing", url: "https://www.fastly.com/documentation/guides/concepts/cache/request-collapsing/" },
    { title: "AWS: Caching Best Practices", url: "https://aws.amazon.com/caching/best-practices/" },
    { title: "Amazon Builders' Library: Caching challenges and strategies", url: "https://builder.aws.com/content/3K9TeXp6strMiJ4vhakpRD7BQWO/caching-challenges-and-strategies" },
    { title: "Varnish: Achieving a high hitrate", url: "https://www.varnish.org/docs/users-guide/increasing-your-hitrate/" },
    { title: "nginx: ngx_http_proxy_module", url: "https://nginx.org/en/docs/http/ngx_http_proxy_module.html" },
    { title: "Go: package singleflight", url: "https://pkg.go.dev/golang.org/x/sync/singleflight" },
    { title: "RFC 5861: HTTP Cache-Control Extensions for Stale Content", url: "https://www.rfc-editor.org/rfc/rfc5861.txt" },
    { title: "AWS: Amazon ElastiCache for e-commerce applications", url: "https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/ecommerce-caching-valkey.html" },
    { title: "Cloudflare: A deep dive into the September 12, 2025 outage", url: "https://blog.cloudflare.com/deep-dive-into-cloudflares-sept-12-dashboard-and-api-outage/" },
    { title: "Amazon Builders' Library: Timeouts, retries, and backoff with jitter", url: "https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter" },
  ],
};

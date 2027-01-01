const service = {
  id: "service",
  kind: "service",
  label: { pl: "serwis zamówień", en: "order service" },
  about: { pl: "przyjmuje zamówienia i zapisuje je w bazie danych", en: "takes the orders and saves them in the database" },
  rows: ["state"],
};
const orders = { id: "orders", label: { pl: "zamówienia", en: "orders" } };
const outbox = { id: "outbox", label: "outbox" };
const db = (rows, ...tables) => ({
  id: "db",
  kind: "db",
  label: { pl: "baza danych", en: "database" },
  about: { pl: "baza serwisu zamówień: przechowuje wiersze zatwierdzonych transakcji", en: "the order service's own database: keeps the rows of committed transactions" },
  rows,
  tables,
});
const relay = {
  id: "relay",
  kind: "relay",
  label: "message relay",
  about: { pl: "wysyła wiadomości z outboxa do brokera", en: "sends the messages from the outbox to the broker" },
  rows: ["state"],
};
const numbered = {
  id: "relay",
  kind: "relay",
  label: "message relay",
  about: { pl: "pamięta ostatni wysłany numer i szuka w outboxie większych", en: "remembers the last number that it sent and looks in the outbox for greater ones" },
  rows: ["last"],
  asks: { pl: "pyta o numer", en: "looks for" },
};
const broker = {
  id: "broker",
  kind: "broker",
  label: "broker",
  about: { pl: "przekazuje wiadomości do magazynu", en: "passes the messages to the warehouse" },
  rows: ["messages"],
};
const keeping = {
  ...broker,
  about: { pl: "trzyma wiadomość, dopóki magazyn nie odeśle ack", en: "keeps a message until the warehouse sends the ack" },
  rows: ["messages", "held"],
};
const warehouse = {
  id: "warehouse",
  kind: "consumer",
  label: { pl: "magazyn", en: "warehouse" },
  about: { pl: "konsument: pakuje paczkę, gdy przyjdzie wiadomość", en: "consumer: packs a parcel when a message arrives" },
  rows: ["parcels"],
};
const idempotent = {
  ...warehouse,
  about: { pl: "idempotentny konsument: powtórzona wiadomość niczego nie zmienia", en: "idempotent consumer: a repeated message changes nothing" },
  rows: ["parcels", "repeated"],
  board: { pl: "przetworzone", en: "processed" },
};
const saving = {
  ...idempotent,
  about: { pl: "konsument: zapisuje paczkę i numer wiadomości we własnej bazie", en: "consumer: saves the parcel and the message number in its own database" },
  rows: ["state", "parcels", "listed"],
};

const delivery = { id: "broker-warehouse", from: "broker", to: "warehouse" };

const direct = { leave: 0.6, dock: 1.45, commit: 1.6 };
const relayed = {
  leave: 0.5,
  dock: 1.5,
  commit: 1.7,
  sends: [{ take: 2.6, send: 3.3, land: 3.9, out: 4.1, door: 4.8 }],
  records: [{ show: 3.9, land: 4.5 }],
};
const sent = {
  leave: -3,
  dock: -2,
  commit: -1.6,
  sends: [{ take: -1.2, send: -0.9, land: -0.6 }],
  records: [{ show: -0.6, land: -0.1 }],
};
const earlier = { place: 0, leave: 0.2, dock: 0.9 };
const later = { place: 1, leave: 0.2, dock: 0.9, commit: 1.4 };

const outboxScene = (consumer, story, { seller = service, sender = relay, store = db(["orders", "unsent"], orders, outbox), queue = broker } = {}) => ({
  entities: [seller, store, sender, queue, consumer],
  links: [
    { id: "service-db", from: "service", to: "db" },
    { id: "db-relay", from: "db", to: "relay" },
    { id: "relay-broker", from: "relay", to: "broker" },
    delivery,
  ],
  story,
});

const directScene = (seller, consumer, story) => ({
  entities: [{ ...seller, shelf: true }, db(["orders"], orders), broker, consumer],
  links: [
    { id: "service-db", from: "service", to: "db" },
    { id: "service-broker", from: "service", to: "broker" },
    delivery,
  ],
  story,
});

const RESULT = ["orders", "parcels", "doubled", "missing"];

const sentAt = (take) => ({
  sends: [{ take, send: take + 0.7, land: take + 1.3, out: take + 1.5, door: take + 2.2 }],
  records: [{ show: take + 1.3, land: take + 1.9 }],
});
const first = { out: 0.5, door: 1.2 };
const repeat = { out: 4.9, door: 5.6 };
const written = { open: 1.2, commit: 2 };
const cut = { open: 2.5, gone: 4 };
const packed = { ...repeat, enter: 6.3, parcel: { open: 6.6, commit: 7 } };
const known = { ...repeat, aside: 6.3 };

const early = { sends: [{ send: 1.2, land: 1.7, out: 3.6, door: 4.4 }] };
const UNDONE = 2.9;

const packing = { ...warehouse, tall: true };
const sending = { ...relay, tall: true };

const tests = [
  {
    id: "service",
    name: { pl: "Serwis", en: "Service" },
    title: { pl: "Serwis zamówień: awaria w trakcie zamówienia", en: "Order service: a crash in the middle of an order" },
    hint: { pl: "Kliknij, aby sprawdzić serwis.", en: "Click to test the service." },
    label: { pl: "Sprawdź serwis", en: "Test the service" },
    watch: {
      pl: ["Klamra to commit. Zobacz, co serwis zdążył zrobić przed awarią: zapisać zamówienie, wysłać wiadomość czy zapisać jedno i drugie.", "Czerwone puste miejsce pokazuje, czego brakuje: paczki w magazynie albo zamówienia w bazie."],
      en: ["The clamp is the commit. See what the service did before the crash: save the order, send the message, or save both.", "A red empty place shows what is missing: the parcel in the warehouse or the order in the database."],
      when: [{ at: "service-down" }, [{ at: "missing-1", ring: "warehouse" }, { at: "stray-1", ring: "db" }]],
    },
    setting: { pl: "Jak serwis wysyła wiadomość", en: "How the service sends the message" },
    options: [
      {
        id: "commit",
        name: { pl: "Najpierw\ncommit", en: "Commit\nfirst" },
        title: { pl: "Serwis najpierw zapisuje zamówienie, a potem sam wysyła wiadomość", en: "The service first saves the order, and then sends the message itself" },
        about: { pl: "zapisuje zamówienie, a po commicie wysyła wiadomość do brokera", en: "saves the order, and after the commit sends the message to the broker" },
        legend: ["row", "msg", "open", "lost"],
        crash: {
          before: {
            alt: {
              pl: "Serwis pada przed commitem, więc baza wycofa zamówienie 1. Wiadomość też nie wyszła. Nie będzie ani zamówienia, ani paczki, więc dane są spójne.",
              en: "The service crashes before the commit, so the database rolls back order 1. The message did not go out either. There will be no order and no parcel, so the data is consistent.",
            },
            still: UNDONE,
            moments: { gone: 3.1, sends: [{ lost: 2.8, gone: 6.6 }] },
          },
          after: {
            alt: {
              pl: "Serwis zapisał zamówienie 1 i padł, zanim wysłał wiadomość. Zamówienie jest w bazie, ale brakuje paczki 1.",
              en: "The service saved order 1 and crashed before it sent the message. The order is in the database, but parcel 1 is missing.",
            },
            moments: { commit: 1.7, sends: [{ lost: 2.8, gone: 6.6 }], missing: 3.4 },
          },
        },
      },
      {
        id: "send",
        name: { pl: "Najpierw\nwysłanie", en: "Send\nfirst" },
        title: { pl: "Serwis wysyła wiadomość, zanim transakcja kończy się commitem", en: "The service sends the message before the transaction commits" },
        about: { pl: "wysyła wiadomość do brokera, a dopiero potem robi commit", en: "sends the message to the broker, and only then commits" },
        legend: ["row", "msg", "open"],
        crash: {
          before: {
            alt: {
              pl: "Serwis wysłał wiadomość 1 i padł przed commitem. Magazyn spakował paczkę 1, ale zamówienia 1 nie ma w bazie.",
              en: "The service sent message 1 and crashed before the commit. The warehouse packed parcel 1, but order 1 is not in the database.",
            },
            moments: { ...early, gone: 3.1 },
          },
          after: {
            alt: {
              pl: "Serwis wysłał wiadomość 1, zrobił commit i dopiero potem padł. Jest zamówienie 1 i paczka 1, ale tylko dlatego, że awaria nie przyszła przed commitem.",
              en: "The service sent message 1, committed, and only then crashed. There is order 1 and parcel 1, but only because the crash did not come before the commit.",
            },
            moments: { ...early, commit: 1.95 },
          },
        },
      },
      {
        id: "outbox",
        name: { pl: "Zapis\nw outboxie", en: "Save in\nthe outbox" },
        title: { pl: "Serwis zapisuje zamówienie i wiadomość w jednej transakcji", en: "The service saves the order and the message in one transaction" },
        about: { pl: "zapisuje zamówienie i wiadomość w jednej transakcji", en: "saves the order and the message in one transaction" },
        outboxed: true,
        legend: ["row", "msg", "open", "waits", "sent"],
        crash: {
          before: {
            alt: {
              pl: "Serwis pada przed commitem, więc baza wycofa oba wiersze naraz. Nie będzie ani zamówienia 1, ani wiadomości, więc dane są spójne.",
              en: "The service crashes before the commit, so the database rolls back both rows together. There will be no order 1 and no message, so the data is consistent.",
            },
            still: UNDONE,
            moments: { gone: 3.1, sends: [], records: [] },
          },
          after: {
            alt: {
              pl: "Serwis padł po commicie, ale wiadomość 1 była już w outboxie. Message relay ją wysłał: jest zamówienie 1 i paczka 1.",
              en: "The service crashed after the commit, but message 1 was already in the outbox. The relay sent it: there is order 1 and parcel 1.",
            },
            moments: { commit: 1.7, ...sentAt(3) },
          },
        },
      },
    ],
    scene({ about, outboxed, legend, still = 6, moments }) {
      const story = {
        length: 7.6,
        still,
        totals: ["orders", "parcels", "missing", "stray"],
        legend,
        breaks: { service: [2.4, 6.6] },
        orders: [{ at: 0, leave: 0.5, dock: 1.2, ...moments }],
      };
      return outboxed ? outboxScene(packing, story, { sender: sending, seller: { ...service, about } }) : directScene({ ...service, about }, packing, story);
    },
  },
  {
    id: "relay",
    name: "Relay",
    title: { pl: "Message relay: spóźniony commit", en: "Message relay: a late commit" },
    hint: { pl: "Kliknij, aby sprawdzić message relay.", en: "Click to test the relay." },
    label: { pl: "Sprawdź message relay", en: "Test the relay" },
    watch: {
      pl: ["Przerywana ramka to otwarta transakcja. Górny wiersz trafia do tabeli pierwszy, ale commit ma drugi.", "Zobacz, po której stronie linii leży górny wiersz po swoim commicie. Czerwone puste miejsce to brakująca paczka."],
      en: ["A dashed edge is an open transaction. The upper row is in the table first, but it commits second.", "See on which side of the line the upper row lies after its commit. A red empty place is a missing parcel."],
      when: [{ at: "orders-2", ring: "db" }, [{ at: "missing-1", ring: "db" }, { at: "orders-1", ring: "db" }]],
    },
    setting: { pl: "Co robi message relay, gdy trwa starsza transakcja", en: "What the relay does while an older transaction runs" },
    options: [
      {
        id: "now",
        name: { pl: "Nie czeka na\nspóźniony commit", en: "Does not wait for\nthe late commit" },
        title: { pl: "Message relay od razu bierze każdy zatwierdzony wiersz z większym numerem", en: "The relay at once takes each committed row with a greater number" },
        alt: {
          pl: "Wiersz 1 jest zapisany, ale message relay pyta już tylko o numery większe niż 2. Brakuje paczki 1.",
          en: "Row 1 is saved, but the relay now asks only for numbers greater than 2. Parcel 1 is missing.",
        },
        about: { pl: "pamięta ostatni wysłany numer i od razu bierze większe", en: "remembers the last number that it sent and takes greater ones at once" },
        still: 8,
        moments: [{ sends: [], missing: 7.1 }, { sends: [{ take: 2.4, send: 2.9, land: 3.4, out: 4.1, door: 4.7 }] }],
      },
      {
        id: "waits",
        name: { pl: "Czeka na\nspóźniony commit", en: "Waits for\nthe late commit" },
        title: { pl: "Message relay czeka, aż skończy się każda starsza transakcja", en: "The relay waits until each older transaction ends" },
        alt: {
          pl: "Message relay poczekał na commit wiersza 1, a potem wysłał obie wiadomości. Oba zamówienia mają swoje paczki.",
          en: "The relay waited for the commit of row 1 and then sent both messages. Both orders have their parcels.",
        },
        about: { pl: "bierze wiersz dopiero wtedy, gdy nie trwa żadna starsza transakcja", en: "takes a row only when no older transaction still runs" },
        still: 10.2,
        waits: 0,
        moments: [{ sends: [{ take: 6.8, send: 7.3, land: 7.8, out: 7.9, door: 8.5 }] }, { sends: [{ take: 6.9, send: 7.5, land: 8, out: 8.1, door: 8.7 }] }],
      },
    ],
    scene: ({ about, still, waits, moments: [older, newer] }) =>
      outboxScene(
        packing,
        {
          length: 10.8,
          still,
          totals: RESULT,
          legend: ["row", "msg", "open", "line", "pause"],
          breaks: {},
          looks: [2.8, 6.5],
          waits,
          orders: [
            { at: 0, ...earlier, commit: 5.9, ...older },
            { at: 0.7, ...later, ...newer },
          ],
        },
        { sender: { ...numbered, about, rows: ["state", "last"] }, store: db(["orders"], orders, outbox) },
      ),
  },
  {
    id: "warehouse",
    name: { pl: "Magazyn", en: "Warehouse" },
    title: { pl: "Magazyn: awaria przed ack", en: "Warehouse: a crash before the ack" },
    hint: { pl: "Kliknij, aby sprawdzić magazyn.", en: "Click to test the warehouse." },
    label: { pl: "Sprawdź magazyn", en: "Test the warehouse" },
    watch: {
      pl: ["Klamra to commit. Zobacz, co obejmuje pierwsza: paczkę, numer na liście czy jedno i drugie.", "Zapis w przerywanej ramce znika przy awarii. Broker nie dostał ack, więc wysyła wiadomość jeszcze raz."],
      en: ["The clamp is the commit. See what the first one closes over: the parcel, the number on the list, or both.", "A write with a dashed edge is lost in the crash. The broker got no ack, so it sends the message again."],
      when: [[{ at: "both-1", ring: "warehouse" }, { at: "parcels-1", ring: "warehouse" }, { at: "numbered-1", ring: "warehouse" }], { at: "warehouse-down" }],
    },
    setting: { pl: "Jak zapisuje magazyn", en: "How the warehouse saves" },
    options: [
      {
        id: "none",
        name: { pl: "Bez\nlisty", en: "No\nlist" },
        title: { pl: "Magazyn zapisuje tylko paczkę, bez numeru wiadomości", en: "The warehouse saves only the parcel, not the message number" },
        alt: {
          pl: "Magazyn padł, zanim wysłał ack. Wiadomość przyszła jeszcze raz, a magazyn nie ma listy, więc są dwie paczki z numerem 1.",
          en: "The warehouse crashed before it sent the ack. The message came again, and the warehouse has no list, so there are two parcels with number 1.",
        },
        about: { pl: "konsument: zapisuje tylko paczkę, bez numeru wiadomości", en: "consumer: saves only the parcel, not the message number" },
        still: 8,
        moments: { deliveries: [{ ...first, parcel: written }, packed], ack: { send: 9.4, land: 10 } },
      },
      {
        id: "parcel",
        name: { pl: "Najpierw\npaczka", en: "Parcel\nfirst" },
        title: { pl: "Dwa commity: najpierw paczka, potem numer na liście", en: "Two commits: first the parcel, then the number on the list" },
        alt: {
          pl: "Magazyn padł, zanim zapisał numer 1 na liście. Wiadomość przyszła jeszcze raz i są dwie paczki z numerem 1.",
          en: "The warehouse crashed before it saved number 1 on the list. The message came again, and there are two parcels with number 1.",
        },
        about: { pl: "konsument: zapisuje najpierw paczkę, a potem w osobnym commicie numer", en: "consumer: saves the parcel first, and then the number in a separate commit" },
        list: true,
        still: 8,
        moments: { deliveries: [{ ...first, parcel: written, number: cut }, { ...packed, number: { open: 8.2, commit: 8.6 } }], ack: { send: 9.4, land: 10 } },
      },
      {
        id: "number",
        name: { pl: "Najpierw\nnumer", en: "Number\nfirst" },
        title: { pl: "Dwa commity: najpierw numer na liście, potem paczka", en: "Two commits: first the number on the list, then the parcel" },
        alt: {
          pl: "Magazyn zapisał numer 1 na liście i padł, zanim zapisał paczkę. Powtórzona koperta trafiła na bok. Brakuje paczki 1.",
          en: "The warehouse saved number 1 on the list and crashed before it saved the parcel. The repeated envelope went aside. Parcel 1 is missing.",
        },
        about: { pl: "konsument: zapisuje najpierw numer, a potem w osobnym commicie paczkę", en: "consumer: saves the number first, and then the parcel in a separate commit" },
        list: true,
        still: 8.6,
        moments: { deliveries: [{ ...first, enter: 2.2, number: written, parcel: cut }, known], ack: { send: 6.9, land: 7.5 }, missing: 7.8 },
      },
      {
        id: "both",
        name: { pl: "Wspólny\ncommit", en: "One\ncommit" },
        title: { pl: "Jeden commit: paczka i numer w jednej transakcji", en: "One commit: the parcel and the number in one transaction" },
        alt: {
          pl: "Magazyn zapisał paczkę i numer w jednej transakcji, a potem padł. Powtórzona koperta trafiła na bok. Jest jedna paczka z numerem 1.",
          en: "The warehouse saved the parcel and the number in one transaction and then crashed. The repeated envelope went aside. There is one parcel with number 1.",
        },
        about: { pl: "konsument: zapisuje paczkę i numer w jednym commicie", en: "consumer: saves the parcel and the number in one commit" },
        list: true,
        still: 8.6,
        moments: { deliveries: [{ ...first, parcel: written, number: written }, known], ack: { send: 6.9, land: 7.5 } },
      },
    ],
    scene: ({ about, list, still, moments }) =>
      outboxScene(
        list ? { ...saving, about } : { ...packing, about, rows: ["state", "parcels"] },
        {
          length: 10.8,
          still,
          totals: RESULT,
          legend: ["msg", "sent", "again", "open", "ack"],
          breaks: { warehouse: [3.4, 4.7] },
          orders: [{ at: 0, ...sent, ...moments }],
        },
        { sender: sending, queue: keeping },
      ),
  },
];

const lab = {
  widest: { service: "outbox" },
  controls: [
    { id: "test", kind: "segments", start: "warehouse", name: { pl: "Sprawdź", en: "Test" }, title: { pl: "Co sprawdzasz", en: "What you test" }, options: tests },
    ...tests.map(({ id, setting, options }) => ({ id, kind: "segments", of: "test", start: options[0].id, title: setting, options })),
    {
      id: "crash",
      kind: "segments",
      of: "test",
      on: "service",
      start: "after",
      title: { pl: "Kiedy serwis pada", en: "When the service crashes" },
      options: [
        { id: "before", name: { pl: "Awaria przed\ncommitem", en: "Crash before\nthe commit" }, title: { pl: "Awaria przed commitem", en: "A crash before the commit" } },
        { id: "after", name: { pl: "Awaria po\ncommicie", en: "Crash after\nthe commit" }, title: { pl: "Awaria po commicie", en: "A crash after the commit" } },
      ],
    },
  ],
  step(values) {
    const test = tests.find(({ id }) => id === values.test);
    const chosen = test.options.find(({ id }) => id === values[test.id]);
    const option = { ...chosen, ...chosen.crash?.[values.crash] };
    const { entities, ...scene } = test.scene(option);
    const hands = Object.fromEntries(tests.filter((other) => other !== test).map(({ id, hint, label }) => [id, { set: { test: id }, hint, label }]));
    return {
      chapter: "experiment",
      title: { pl: "Dokładnie jedna paczka?", en: "Exactly one parcel?" },
      lead: option.title,
      body: {
        pl: [
          "Przy których ustawieniach każde zapisane zamówienie ma dokładnie jedną paczkę, a każda paczka ma swoje zamówienie? Wybierz serwis, message relay albo magazyn i sprawdź po kolei jego ustawienia.",
          "Włącz pauzę i wybierz ustawienie, a od razu zobaczysz jego wynik. W teście „Serwis” wybierasz też, czy awaria przychodzi przed commitem, czy po nim: dobre ustawienie wytrzymuje obie. Poza tym w każdym teście o różnicy decyduje tylko ustawienie. Każdy test sprawdza tylko jedną część. Dokładnie jedna paczka wymaga dobrych ustawień wszystkich trzech naraz: serwisu, message relay i magazynu.",
        ],
        en: [
          "With which settings does each saved order have exactly one parcel, and each parcel an order? Choose the service, the relay or the warehouse, and try its settings one by one.",
          "Pause, then choose a setting, and you see its result at once. In the test “Service” you also choose whether the crash comes before the commit or after it: a good setting survives both. Apart from that, in each test only the setting makes the difference. Each test checks only one part. Exactly one parcel needs good settings in all three at the same time: the service, the relay and the warehouse.",
        ],
      },
      watch: test.watch,
      note: "testing",
      alt: option.alt,
      scene: { ...scene, entities: entities.map((entity) => ({ ...entity, hand: hands[entity.id], tested: entity.id === test.id })) },
    };
  },
};

export default {
  id: "transactional-outbox",
  lab,
  names: {
    service: { pl: "serwis", en: "service" },
    db: { pl: "bazie danych", en: "database" },
    relay: { pl: "message relay", en: "(message )?relay" },
    broker: { pl: "broker\\p{L}*", en: "broker" },
    warehouse: { pl: "magazyn\\p{L}*", en: "warehouse" },
  },
  title: "Transactional outbox",
  trouble: { pl: "Zamówienie jest, a wiadomość przepada.", en: "The order is saved, but the message is lost." },
  summary: {
    pl: "Jak zapisać dane i wysłać wiadomość, gdy baza danych i broker nie mają wspólnej transakcji.",
    en: "How to save data and send a message when the database and the broker share no transaction.",
  },
  words: "idempotencja, deduplikacja, change data capture, exactly-once, ponowienie, retry",
  minutes: 10,
  level: { pl: "Średni", en: "Intermediate" },
  steps: [
    {
      short: { pl: "Dwa zapisy", en: "Two writes" },
      chapter: "problem",
      title: { pl: "Dwa zapisy bez wspólnej transakcji", en: "Two writes with no shared transaction" },
      body: {
        pl: [
          "Przy każdym zamówieniu serwis zapisuje wiersz w bazie danych i wysyła przez brokera wiadomość do magazynu. To dwa zapisy w dwóch systemach (dual write): gdy jeden się nie uda, dane mogą stać się niespójne.",
          "Serwis może paść po commicie, zanim wyśle wiadomość. Wysłanie jej przed commitem też nie pomaga: po wycofaniu transakcji magazyn spakuje paczkę do zamówienia, którego nie ma w bazie. Transakcja rozproszona (two-phase commit, 2PC) też ma wadę: gdy broker nie działa, serwis nie przyjmie zamówienia. Część baz i brokerów w ogóle jej nie obsługuje.",
        ],
        en: [
          "For each order, the service saves a row in the database and sends the warehouse a message through the broker. These are two writes to two systems (a dual write): if one write fails, the data can become inconsistent.",
          "The service can crash after the commit, before it sends the message. Sending before the commit does not help: if the transaction rolls back, the warehouse packs a parcel for an order that was not saved. A distributed transaction (two-phase commit, 2PC) has a drawback too: while the broker is down, the service cannot accept an order. Some databases and brokers do not support it at all.",
        ],
      },
      takeaway: {
        pl: "Bez wspólnej transakcji może powstać zamówienie bez wiadomości albo wiadomość bez zamówienia.",
        en: "With no shared transaction, you can get an order without a message, or a message without an order.",
      },
      watch: {
        pl: [
          "Płytka to wiersz dla bazy, koperta to wiadomość do magazynu.",
          "Klamra to commit. Przy zamówieniu 2 serwis pada zaraz po commicie, a koperta, którą jeszcze trzyma, przepada.",
          "Wiersz jest w bazie, ale miejsce na paczkę z tym numerem zostaje puste.",
          "Włącz pauzę i cofnij czas tuż przed awarię: zobacz, gdzie jest wtedy koperta.",
        ],
        en: [
          "A tile is a row for the database, an envelope is a message to the warehouse.",
          "The clamp is the commit. With order 2, the service crashes right after the commit, and the envelope that it still holds is lost.",
          "The row is in the database, but the place for the parcel with that number stays empty.",
          "Pause, then go back to just before the crash: see where the envelope is then.",
        ],
        when: [{ at: "start+1.0", ring: "service" }, { at: "lost-2", ring: "service" }, { at: "lost-2+2.0", ring: "warehouse" }, { at: "orders-2+0.35", ring: "service" }],
      },
      proof: [
        {
          claim: {
            pl: "Serwis zapisuje dane w dwóch różnych systemach, na przykład w bazie danych i w brokerze. Gdy jeden z zapisów się nie uda, dane mogą stać się niespójne.",
            en: "A service writes to two different systems, for example a database and a message broker. A failure in one of the writes can leave the data inconsistent.",
          },
          quote: "A dual write operation occurs when an application writes to two different systems; for example, when a microservice needs to persist data in the database and send a message to notify other systems. A failure in one of these operations might result in inconsistent data.",
          source: 1,
          part: 0,
        },
        {
          claim: {
            pl: "Serwis, który wysyła wiadomość w trakcie transakcji, nie ma pewności, że transakcja zakończy się commitem. Serwis, który wysyła ją po commicie, może paść, zanim ją wyśle.",
            en: "A service that sends the message during the transaction has no guarantee that the transaction will commit. A service that sends it after the commit can crash before it sends the message.",
          },
          quote: "But without using 2PC, sending a message in the middle of a transaction is not reliable. There’s no guarantee that the transaction will commit. Similarly, if a service sends a message after committing the transaction there’s no guarantee that it won’t crash before sending the message.",
          source: 0,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Gdy wiadomość wyjdzie, a zapis w bazie się nie uda, konsument działa na podstawie zmiany, której nie ma, i dane stają się niespójne.",
            en: "When the message goes out but the database update fails, the consumer acts on a change that does not exist. The data becomes inconsistent.",
          },
          quote: "If the flight database update fails but the notification is sent out, the payment service will process the payment based on the event notification. This will cause downstream data inconsistencies.",
          source: 1,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Baza danych albo broker mogą nie obsługiwać transakcji rozproszonej (2PC). Nawet gdy obie strony ją obsługują, często jest niepożądana, bo wiąże serwis i z bazą, i z brokerem.",
            en: "The database or the broker might not support a distributed transaction (2PC). Even if both do, it is often undesirable, because it couples the service to both.",
          },
          quote: "The database and/or the message broker might not support 2PC. And even if they do, it’s often undesirable to couple the service to both the database and the message broker.",
          source: 0,
          part: 1,
        },
        {
          claim: {
            pl: "Przy 2PC serwis potrzebuje jednocześnie działającej bazy danych i działającego brokera (w źródle: Kafki), więc jego łączna dostępność spada.",
            en: "With 2PC, the service needs both the database and the broker (in the source: Kafka) to be up at the same time, so its overall availability is lower.",
          },
          quote: "Whereas with 2PC, it needs two resources, the database and the Kafka cluster, which means that the service’s overall availability actually is lower.",
          source: 5,
          part: 1,
        },
      ],
      note: "interrupted",
      alt: {
        pl: "Serwis pada po zapisie zamówienia. Wiadomość przepada, a magazyn nie pakuje paczki.",
        en: "The service crashes after it saves the order. The message is lost, and the warehouse packs no parcel.",
      },
      scene: directScene(service, warehouse, {
        length: 11.4,
        still: 9,
        legend: ["row", "msg", "lost"],
        breaks: { service: [7, 10.5] },
        orders: [
          { at: 0, ...direct, sends: [{ send: 1.8, land: 2.6, out: 2.9, door: 3.7 }] },
          { at: 5, ...direct, sends: [{ lost: 2.4, gone: 5.5 }], missing: 3 },
        ],
      }),
    },
    {
      short: "Outbox",
      chapter: "solution",
      title: { pl: "Jedna transakcja, dwa wiersze", en: "One transaction, two rows" },
      body: {
        pl: [
          "W jednej transakcji serwis zapisuje w bazie danych dwa wiersze: zamówienie i wiadomość, która czeka w tabeli outbox. Serwis nic nie wysyła do brokera, więc przyjmuje zamówienia, nawet gdy broker nie działa.",
          "Osobny proces, message relay, wysyła potem wiadomości do brokera: z opóźnieniem, a czasem więcej niż raz. Tutaj message relay odpytuje tabelę outbox (polling). Inny rodzaj czyta log transakcji bazy (CDC).",
        ],
        en: [
          "In one transaction, the service saves two rows in the database: the order, and the message, which waits in the outbox table. The service sends nothing to the broker, so it accepts orders even while the broker is down.",
          "A separate process, the message relay, later sends the messages to the broker: with a delay, and sometimes more than once. Here the relay queries the outbox table (polling). Another kind reads the transaction log of the database (CDC).",
        ],
      },
      takeaway: {
        pl: "Jeden commit zapisuje zamówienie i wiadomość: oba wiersze albo żaden. Message relay wysyła ją dopiero po commicie.",
        en: "One commit saves the order and the message: both rows or none. The relay sends the message only after the commit.",
      },
      watch: {
        pl: [
          "Zamówienie i wiadomość jadą na jednej tacy, a jedna klamra, czyli commit, zapisuje oba wiersze.",
          "Serwis znów pada po commicie, ale nic nie przepada: wiadomość czeka w outboxie.",
          "Pusta kratka przy wierszu: wiadomość czeka. Kratka z ✓: broker przyjął wiadomość, a message relay to odnotował.",
        ],
        en: [
          "The order and the message travel on one tray, and one clamp (the commit) saves both rows.",
          "The service crashes after the commit again, but nothing is lost: the message waits in the outbox.",
          "An empty box on a row: the message waits. A box with a ✓: the broker received the message, and the relay recorded that.",
        ],
        when: [{ at: "orders-1", ring: "db" }, { at: "service-down+0.3", ring: "db" }, { at: "messages-1", ring: "db" }],
      },
      proof: [
        {
          claim: {
            pl: "Serwis zapisuje wiadomość w bazie danych w tej samej transakcji, która zmienia dane biznesowe, a osobny proces wysyła ją potem do brokera.",
            en: "The service stores the message in the database in the same transaction that updates the business data. A separate process then sends it to the broker.",
          },
          quote: "The solution is for the service that sends the message to first store the message in the database as part of the transaction that updates the business entities. A separate process then sends the messages to the message broker.",
          source: 0,
          part: [0, 1],
        },
        {
          claim: {
            pl: "Message relay wysyła do brokera wiadomości zapisane w outboxie.",
            en: "The message relay sends the messages stored in the outbox to the broker.",
          },
          quote: "Message relay - sends the messages stored in the outbox to the message broker",
          source: 0,
          part: [0, 1],
        },
        {
          claim: {
            pl: "Wiadomość zostanie wysłana wtedy i tylko wtedy, gdy transakcja w bazie danych zakończy się commitem. Cytat nie mówi, kiedy ani ile razy wyjdzie. Zakłada też message relay, który nie pomija wierszy (krok 5).",
            en: "The message is sent if and only if the database transaction commits. The quote does not say when or how many times it goes out. It also assumes a relay that misses no rows (step 5).",
          },
          quote: "Messages are guaranteed to be sent if and only if the database transaction commits",
          source: 0,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Message relay działa niezależnie od serwisu i może ponowić wysłanie, a klienci serwisu tego nie odczują.",
            en: "The relay works apart from the service and can send again, and the clients of the service do not notice.",
          },
          quote: "This happens asynchronously and can be retried if needed, without impacting the clients of the appointment service in any way.",
          source: 5,
          part: [0, 1],
        },
        {
          claim: {
            pl: "Message relay może powstać na różne sposoby. Popularny sposób to CDC, czyli odczyt zmian z logu bazy, na przykład z narzędziem Debezium.",
            en: "A relay can be built in different ways. A popular one is CDC, which reads the changes from the log of the database, for example with Debezium.",
          },
          quote: "Different approaches exist for implementing the outbox relay, with one popular option being log-based change data capture (CDC), using tools such as Debezium.",
          source: 5,
          part: 1,
        },
        {
          claim: {
            pl: "Drugi często polecany sposób to polling: proces w tle regularnie odpytuje tabelę outbox i wysyła nowe wiadomości.",
            en: "The other common way is polling: a background process queries the outbox table at regular intervals and sends the new messages.",
          },
          quote: "Some background process queries the outbox table at regular intervals for newly inserted messages and sends them to Kafka.",
          source: 5,
          part: 1,
        },
      ],
      note: "marking",
      alt: {
        pl: "Serwis pada po commicie. Message relay wysyła wiadomość z outboxa, a magazyn pakuje paczkę.",
        en: "The service crashes after the commit. The relay sends the message from the outbox, and the warehouse packs the parcel.",
      },
      scene: outboxScene(warehouse, {
        length: 11.4,
        still: 8,
        legend: ["row", "msg", "waits", "sent"],
        breaks: { service: [7, 10.5] },
        orders: [
          { at: 0, ...relayed },
          { at: 5, ...relayed },
        ],
      }),
    },
    {
      short: { pl: "Duplikat", en: "Duplicate" },
      chapter: "failure",
      title: { pl: "Ta sama wiadomość przychodzi drugi raz", en: "The same message arrives again" },
      body: {
        pl: [
          "Message relay odnotowuje wysłanie dopiero po potwierdzeniu od brokera, bo odwrotna kolejność groziłaby zgubieniem wiadomości. Jeśli jednak padnie, zanim odnotuje wysłanie, po restarcie wyśle tę samą wiadomość jeszcze raz. Broker też może ją powtórzyć: większość brokerów gwarantuje dostarczenie at-least-once, czyli co najmniej raz.",
          "Dlatego konsument, tutaj magazyn, musi być idempotentny: wielokrotne przetworzenie tej samej wiadomości daje taki sam skutek jak jednokrotne. Może zapisywać na liście identyfikatory przetworzonych wiadomości i pomijać te, które już zna. Identyfikator powstaje razem z wierszem w outboxie, więc przy każdym wysłaniu jest taki sam.",
        ],
        en: [
          "The message relay records a send only after the broker confirms it, because the reverse order could lose the message. But if the relay crashes before it records the send, it sends the same message again after the restart. The broker can repeat it too: most brokers guarantee at-least-once delivery, which means once or more.",
          "So the consumer, here the warehouse, must be idempotent: processing the same message many times has the same effect as processing it once. It can, for example, save the ids of the processed messages on a list and skip those that it already knows. The id is created together with the row in the outbox, so it is the same with every send.",
        ],
      },
      takeaway: {
        pl: "Wiadomość może przyjść ponownie, więc konsument musi być idempotentny.",
        en: "The same message can arrive more than once, so the consumer must be idempotent.",
      },
      watch: {
        pl: [
          "Message relay pada, zanim odnotuje wysłanie: koperta już wyszła, a kratka przy wierszu jest nadal pusta.",
          "Po restarcie wychodzi koperta z tym samym numerem. Znak = mówi, że to ta sama wiadomość.",
          "Magazyn ma już ten numer na swojej liście: odkłada kopertę na bok i nie pakuje drugiej paczki.",
        ],
        en: [
          "The relay crashes before it records the send: the envelope is out, but the box on the row is still empty.",
          "After the restart, an envelope with the same number goes out. The = sign says that it is the same message.",
          "The warehouse already has this number on its list: it puts the envelope aside and packs no second parcel.",
        ],
        when: [{ at: "relay-down" }, { at: "messages-1.2", ring: "broker" }, { at: "repeated-1", ring: "warehouse" }],
      },
      proof: [
        {
          claim: {
            pl: "Message relay może wysłać wiadomość więcej niż raz. Może na przykład paść po jej wysłaniu, zanim to odnotuje. Po restarcie wysyła ją wtedy jeszcze raz.",
            en: "The message relay can send a message more than once. It can, for example, crash after it sends the message but before it records that. After the restart it then sends the message again.",
          },
          quote: "The Message relay might publish a message more than once. It might, for example, crash after publishing a message but before recording the fact that it has done so. When it restarts, it will then publish the message again.",
          source: 0,
          part: 0,
        },
        {
          claim: {
            pl: "W przykładzie AWS osobny proces usuwa wiersz z outboxa dopiero wtedy, gdy broker (Amazon SQS) potwierdzi przyjęcie wiadomości. W scenie rolę usunięcia pełni znak ✓.",
            en: "In the AWS example, a separate process deletes the row from the outbox only when the broker (Amazon SQS) confirms the message. In the scene, the ✓ plays the role of the delete.",
          },
          quote: "A separate service is in charge of regularly scanning the outbox table for new events, sending them to Amazon SQS, and deleting them from the table if Amazon SQS responds successfully.",
          source: 1,
          part: 0,
        },
        {
          claim: {
            pl: "Większość brokerów, na przykład Apache Kafka i RabbitMQ, gwarantuje dostarczenie at-least-once. Wiadomość dotrze do konsumenta mimo awarii, ale broker może dostarczyć ją więcej niż raz.",
            en: "Most brokers, for example Apache Kafka and RabbitMQ, guarantee at-least-once delivery. A message reaches the consumer in spite of a failure, but the broker can deliver it more than once.",
          },
          quote: "Most brokers, including Azure Service Bus, Azure Event Hubs, Apache Kafka, and RabbitMQ, provide at-least-once delivery. This guarantee ensures that a message reaches a consumer even when failures occur, but also means that the broker can deliver the same message more than once.",
          source: 2,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Konsument musi być idempotentny; może na przykład pamiętać identyfikatory wiadomości, które już przetworzył.",
            en: "The consumer must be idempotent; it can, for example, track the ids of the messages that it has already processed.",
          },
          quote: "As a result, a message consumer must be idempotent, perhaps by tracking the IDs of the messages that it has already processed.",
          source: 0,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Idempotentny znaczy, że wielokrotne przetworzenie tej samej wiadomości daje taki sam skutek jak jednokrotne.",
            en: "Idempotent means that processing the same message many times has the same effect as processing it once.",
          },
          quote: "Design message consumers so that processing the same message more than once has the same effects as processing it once.",
          source: 2,
          part: 1,
        },
        {
          claim: {
            pl: "Identyfikator musi oznaczać tę samą wiadomość przy każdym powtórzeniu. Nadaje go nadawca albo wynika on z samej operacji.",
            en: "The id must stand for the same message in every repeat. The sender assigns it, or it comes from the operation itself.",
          },
          quote: "The deduplication key must uniquely and consistently identify the logical message across every redelivery. Use either a producer-assigned message identifier or a business-level idempotency key that identifies the specific logical operation",
          source: 2,
          part: 1,
        },
      ],
      note: "repeating",
      alt: {
        pl: "Message relay wysyła tę samą wiadomość drugi raz. Magazyn zna jej numer i nie pakuje drugiej paczki.",
        en: "The relay sends the same message a second time. The warehouse knows its number and packs no second parcel.",
      },
      scene: outboxScene(idempotent, {
        length: 10.8,
        still: 10,
        totals: ["orders", "messages", "deliveries", "parcels"],
        legend: ["row", "msg", "waits", "sent", "again", "lost"],
        breaks: { relay: [3.3, 5.8] },
        orders: [
          {
            at: 0,
            leave: 0.4,
            dock: 1.2,
            commit: 1.4,
            sends: [
              { take: 1.8, send: 2.4, land: 3, out: 4, door: 4.7 },
              { take: 6.2, send: 6.8, land: 7.4, out: 8, door: 8.7, aside: 9.4 },
            ],
            records: [
              { show: 3, lost: 3.6, gone: 5.8 },
              { show: 7.4, land: 8 },
            ],
          },
        ],
      }),
    },
    {
      short: { pl: "Konsument", en: "Consumer" },
      chapter: "solution",
      title: { pl: "Numer i paczka w jednej transakcji", en: "Number and parcel in one transaction" },
      body: {
        pl: [
          "Magazyn zapisuje w swojej bazie paczkę i numer wiadomości na liście. Gdy najpierw zatwierdzi samą paczkę, awaria przed commitem numeru zostawia paczkę bez numeru. Broker nie dostał ack, czyli potwierdzenia przetworzenia, więc dostarcza wiadomość jeszcze raz i powstaje druga paczka.",
          "Rozwiązanie jak w kroku 2: oba zapisy w jednej transakcji (wzorzec Inbox), a ack dopiero po commicie. Transakcja zaczyna się od INSERT numeru, który jest kluczem głównym listy. Gdy ta sama wiadomość wróci po commicie, baza zgłasza zduplikowany klucz. Magazyn wycofuje wtedy całą transakcję i wysyła tylko ack.",
        ],
        en: [
          "The warehouse saves the parcel and the message number on the list in its own database. If it first commits the parcel alone, a crash before the commit of the number leaves a parcel without its number. The broker got no ack, the confirmation of the processing, so it delivers the message again, and a second parcel appears.",
          "The solution is the same as in step 2: both writes in one transaction (the Inbox pattern), and the ack only after the commit. The transaction starts with the INSERT of the number, the primary key of the list. When the same message comes again after the commit, the database reports a duplicate key. The warehouse then rolls back the whole transaction and sends only the ack.",
        ],
      },
      takeaway: {
        pl: "Numer wiadomości i zmianę danych konsumenta zapisuje jedna transakcja, a ack wychodzi dopiero po commicie.",
        en: "One transaction saves the message number and the change of the consumer's data. The ack goes out only after the commit.",
      },
      watch: {
        pl: [
          "Broker wysyła kopię, a oryginał trzyma, dopóki na puste pole nie trafi zielona karta ack.",
          "Najpierw klamra, czyli commit, obejmuje samą paczkę. Po awarii numeru nie ma na liście i powstaje druga paczka.",
          "Potem, z licznikami od zera, jedna klamra obejmuje paczkę i numer. Po takiej samej awarii są oba zapisy, więc powtórzona koperta trafia na bok.",
        ],
        en: [
          "The broker sends a copy and keeps the original until a green ack card lands on the empty place.",
          "First, the clamp (the commit) closes over the parcel alone. After the crash the number is not on the list, and a second parcel appears.",
          "Then the totals restart from zero, and one clamp closes over the parcel and the number. After the same crash both are there, so the repeated envelope goes aside.",
        ],
        when: [{ at: "start+0.9", ring: "broker" }, { at: "doubled-1", ring: "warehouse" }, { at: "repeated-2", ring: "warehouse" }],
      },
      proof: [
        {
          claim: {
            pl: "Gdy konsument najpierw przetwarza wiadomość, a potem osobno zapisuje jej identyfikator, awaria między tymi krokami zostawia skutek bez identyfikatora. Konsument przetworzy wtedy powtórzoną wiadomość drugi raz.",
            en: "When the consumer processes the message and then separately saves its id, a crash between the two steps leaves the effect without the id. The consumer then processes the repeated message again.",
          },
          quote: "If a consumer processes a message and then records the key in a separate step, a crash between the two operations leaves the side effects applied but the key unrecorded, so the consumer reprocesses the next redelivery.",
          source: 2,
          part: 0,
        },
        {
          claim: {
            pl: "Ack mówi brokerowi, że wiadomość została przetworzona i nie powinna być dostarczona ponownie.",
            en: "The ack tells the broker that the message has been processed and should not be delivered again.",
          },
          quote: "Finally, it acknowledges the message, which tells the message broker that it has been processed successfully and should not be redelivered.",
          source: 7,
          part: 0,
        },
        {
          claim: {
            pl: "Gdy konsument padnie, zanim wyśle ack, broker zakłada, że wiadomość nie została przetworzona, i dostarcza ją jeszcze raz.",
            en: "When the consumer crashes before it sends the ack, the broker assumes that the message was not processed and delivers it again.",
          },
          quote: "A consumer receives and processes a message but fails to acknowledge it because the consumer crashes, the lock expires, or the acknowledgment is lost. The broker assumes the message wasn't processed and delivers it again.",
          source: 2,
          part: 0,
        },
        {
          claim: {
            pl: "Oba zapisy mają wspólny commit albo nie zostaje żaden. Gdy konsument znajduje identyfikator powtórzonej wiadomości, pomija ją. Gdy go nie znajduje, transakcja się nie zakończyła, więc bezpiecznie przetwarza wiadomość od nowa.",
            en: "Both writes commit together or not at all. If the consumer finds the id of the repeated message, it skips the message. If it finds no id, the transaction did not complete, and it safely processes the message again.",
          },
          quote: "If a consumer commits both operations together or not at all, upon redelivery it either finds the marker and skips the message, or finds no marker because the transaction didn't complete and safely reprocesses the message.",
          source: 2,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Numer i skutek zapisane w jednej transakcji to wzorzec Inbox: po stronie konsumenta odpowiada on wzorcowi transactional outbox.",
            en: "The number and the effect saved in one transaction are the Inbox pattern. It is the consumer's counterpart of the transactional outbox.",
          },
          quote: "This transactional variant is the Inbox pattern, and is the consumer-side companion to the producer Transactional Outbox pattern.",
          source: 2,
          part: 1,
        },
        {
          claim: {
            pl: "Konsument przetwarza wiadomość i zapisuje jej identyfikator w jednej niepodzielnej operacji, a dopiero potem wysyła ack.",
            en: "The consumer processes the message and records its id in one atomic operation, and only then acknowledges the message.",
          },
          quote: "If the key doesn't yet exist in the store, process the message and record the key in a single atomic operation, and then acknowledge the message.",
          source: 2,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Transakcja zaczyna się od INSERT identyfikatora wiadomości. Należy on do klucza głównego tabeli, więc INSERT kończy się błędem, jeśli wiadomość została już przetworzona. W źródle kluczem jest para: odbiorca i wiadomość.",
            en: "The transaction starts with the INSERT of the message id. The id is part of the primary key of the table, so the INSERT fails if the message has already been processed. In the source, the key is a pair: the subscriber and the message.",
          },
          quote: "After starting the database transaction, the message handler inserts the message’s ID into the PROCESSED_MESSAGE table. Since the (subscriberId, messageID) is the PROCESSED_MESSAGE table’s primary key the INSERT will fail if the message has been already processed successfully.",
          source: 7,
          part: 1,
        },
        {
          claim: {
            pl: "Gdy INSERT kończy się błędem, konsument wycofuje transakcję i wysyła ack.",
            en: "After the failed INSERT, the consumer rolls back the transaction and acknowledges the message.",
          },
          quote: "The message handler can then abort the transaction and acknowledge the message.",
          source: 7,
          part: 1,
        },
      ],
      note: "committing",
      alt: {
        pl: "Magazyn padł, zanim zapisał numer 1 na liście. Wiadomość przyszła jeszcze raz i są dwie paczki z numerem 1.",
        en: "The warehouse crashed before it saved number 1 on the list. The message came again, and there are two parcels with number 1.",
      },
      scene: outboxScene(
        { ...saving, variants: [{ pl: "2 commity", en: "2 commits" }, { pl: "1 commit", en: "1 commit" }] },
        {
          length: 19.4,
          still: 8,
          half: 11,
          totals: ["orders", "deliveries", "parcels", "doubled"],
          legend: ["msg", "sent", "again", "open", "ack"],
          breaks: { warehouse: [[3.4, 4.7], [14.4, 15.7]] },
          orders: [
            {
              at: 0,
              place: 0,
              ...sent,
              deliveries: [
                { out: 0.5, door: 1.2, parcel: { open: 1.2, commit: 2 }, number: { open: 2.5, gone: 4 } },
                { out: 4.9, door: 5.6, enter: 6.3, parcel: { open: 6.6, commit: 7 }, number: { open: 8.2, commit: 8.6 } },
              ],
              ack: { send: 9.4, land: 10 },
              slide: 10.3,
            },
            {
              at: 11,
              place: 0,
              ...sent,
              deliveries: [
                { out: 0.5, door: 1.2, parcel: { open: 1.2, commit: 2 }, number: { open: 1.2, commit: 2 } },
                { out: 4.9, door: 5.6, aside: 6.3 },
              ],
              ack: { send: 6.9, land: 7.5 },
            },
          ],
        },
        { queue: keeping },
      ),
    },
    {
      short: { pl: "Spóźniony commit", en: "Late commit" },
      chapter: "solution",
      title: { pl: "Jak message relay znajduje nowe wiersze", en: "How the relay finds new rows" },
      body: {
        pl: [
          "Ten message relay nie oznacza wierszy: pamięta ostatni wysłany numer i szuka większych. Wiersz dostaje numer przed commitem, ale inne transakcje widzą go dopiero po commicie. Gdy większy numer wyjdzie pierwszy, message relay pominie wiersz ze spóźnionym commitem.",
          "Zacznij od kratek z kroku 2 albo logu transakcji: nie mają tej pułapki. Gdy liczy się kolejność wiadomości jednego zamówienia, wybierz log: kratki nie zawsze ją zachowują. W PostgreSQL message relay z numerem może czekać na koniec starszych transakcji. Musi pamiętać też identyfikator transakcji, a długa transakcja wstrzymuje nowsze wiadomości.",
        ],
        en: [
          "This relay does not mark the rows: it remembers the last number that it sent and looks for greater ones. A row gets its number before the commit, but other transactions see the row only after the commit. When the greater number goes out first, the relay misses the row that commits late.",
          "Start with the boxes of step 2 or with the transaction log: they do not have this trap. When the order of the messages of one customer order matters, choose the log: the boxes do not always keep it. In PostgreSQL, a relay that remembers a number can wait until the older transactions end. It must also remember the transaction id, and a long transaction holds back the newer messages.",
        ],
      },
      takeaway: {
        pl: "Message relay, który pamięta tylko ostatni numer, może pominąć wiersz ze spóźnionym commitem.",
        en: "A relay that remembers only the last number can miss a row that commits late.",
      },
      watch: {
        pl: [
          "Przerywana ramka to otwarta transakcja. Mniejszy numer trafia do tabeli pierwszy, ale commit ma drugi.",
          "Message relay szuka tylko poniżej linii. Wiersz ze spóźnionym commitem leży nad nią: jest zapisany, ale jego paczki brakuje.",
          "Przy drugiej parze (liczniki od zera) message relay czeka na koniec starszej transakcji. Magazyn pakuje obie paczki.",
        ],
        en: [
          "A dashed edge is an open transaction. The smaller number is in the table first, but it commits second.",
          "The relay looks only below its line. The row that committed late lies above it: it is saved, but its parcel is missing.",
          "With the second pair (the totals restart from zero), the relay waits until the older transaction ends. The warehouse packs both parcels.",
        ],
        when: [{ at: "orders-2", ring: "db" }, { at: "skipped-1", ring: "db" }, { at: "waits-3", ring: "relay" }],
      },
      proof: [
        {
          claim: {
            pl: "PostgreSQL nadaje wierszowi numer przed commitem transakcji. Dlatego kolejność numerów może być inna niż kolejność commitów.",
            en: "PostgreSQL gives a row its number before the transaction commits. So the order of the numbers can differ from the order of the commits.",
          },
          quote: "This is possible because of how Postgres sequences work. They’re evaluated before the transaction commit.",
          source: 3,
          part: 0,
        },
        {
          claim: {
            pl: "Zwykłe zapytanie SELECT w PostgreSQL widzi z innych transakcji tylko to, co zostało zatwierdzone, zanim zapytanie się zaczęło.",
            en: "In PostgreSQL, a plain SELECT query sees of other transactions only the data that was committed before the query began.",
          },
          quote: "a SELECT query (without a FOR UPDATE/SHARE clause) sees only data committed before the query began",
          source: 4,
          part: 0,
        },
        {
          claim: {
            pl: "W przykładzie autora pierwszy commit ma wiersz 13. Message relay zapamiętuje 13, więc następne zapytanie pomija wiersze 11 i 12, które pojawiają się później.",
            en: "In the author's example, number 13 commits first. The relay remembers 13, so the next query skips rows 11 and 12, which appear later.",
          },
          quote: "We’ll update the position with the newly read maximum one (13), and then the following query will use it, skipping records added after that (11 and 12).",
          source: 3,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Message relay, który szuka wierszy nieoznaczonych jako wysłane, znajduje spóźniony wiersz przy następnym odczycie. Źródłem jest artykuł programisty, nie oficjalna dokumentacja.",
            en: "A relay that looks for rows with no sent mark finds the late row the next time it looks. The source is an article by a developer, not official documentation.",
          },
          quote: "A late-committing row simply shows up as unpublished the next time the relay looks.",
          source: 6,
          part: 1,
        },
        {
          claim: {
            pl: "Ten sam artykuł radzi nie szukać wierszy po ostatnim numerze i zapisywać przy każdym wierszu, czy został wysłany.",
            en: "The same article advises against searching by the last number. It says to record on each row whether it was sent.",
          },
          quote: "Sequence order isn't commit order, and late-committing rows get skipped. Track published state per row.",
          source: 6,
          part: 1,
        },
        {
          claim: {
            pl: "Message relay, który odpytuje tabelę, nie zawsze zachowuje kolejność: gdy transakcje trwają równolegle, wiersze mogą stać w tabeli w innej kolejności niż commity.",
            en: "A relay that queries the table does not always keep the order: when transactions run in parallel, the order of the rows can differ from the order of the commits.",
          },
          quote: "If there are multiple transactions running in parallel, and each one emits an outbox message, it can’t be guaranteed that the order of messages in the outbox table—e.g., designated by timestamps or a sequence field—is the same as the order of commits.",
          source: 5,
          part: 1,
        },
        {
          claim: {
            pl: "Message relay, który czyta log transakcji, wysyła wiadomości dokładnie w kolejności commitów.",
            en: "A relay that reads the transaction log emits the messages in exactly the order of the commits.",
          },
          quote: "By tailing the database’s transaction log (e.g. the write-ahead log, WAL, in case of Postgres), events are emitted in the exact same order as transactions were committed to the database",
          source: 5,
          part: 1,
        },
        {
          claim: {
            pl: "Wiadomości muszą trafić do brokera w kolejności, w której wysłał je serwis. Dotyczy to też wielu instancji serwisu, które zmieniają ten sam agregat, tutaj zamówienie.",
            en: "Messages must reach the broker in the order in which the service sent them. This also applies to several service instances that update the same aggregate, here an order.",
          },
          quote: "Messages must be sent to the message broker in the order they were sent by the service. This ordering must be preserved across multiple service instances that update the same aggregate.",
          source: 0,
          part: 1,
        },
        {
          claim: {
            pl: "Message relay bierze wiadomość pod uwagę dopiero wtedy, gdy nie trwa już żadna transakcja starsza od tej, która ją zapisała.",
            en: "The relay considers a message only when no transaction still runs that is older than the one that wrote it.",
          },
          quote: "the basic idea is to consider an outbox event only once there are no more transactions running which are older than the one emitting the outbox event",
          source: 5,
          part: 1,
        },
        {
          claim: {
            pl: "Message relay, który czeka, musi filtrować po identyfikatorze transakcji, a nie po samym numerze.",
            en: "A relay that waits must filter by the id of the transaction, not by the number alone.",
          },
          quote: "To solve that, the only option we have is to filter by the transaction id instead of the global position.",
          source: 3,
          part: 1,
        },
        {
          claim: {
            pl: "Gdy transakcje trwają długo, message relay, który na nie czeka, dostaje wiadomości z opóźnieniem.",
            en: "When transactions last long, a relay that waits for them gets the messages with a delay.",
          },
          quote: "Our queries may be a bit delayed if our transactions last long, so we should ensure they’re processed quickly.",
          source: 3,
          part: 1,
        },
      ],
      note: "waiting",
      alt: {
        pl: "Wiersz 1 jest zapisany, ale message relay pyta już tylko o numery większe niż 2. Brakuje paczki 1.",
        en: "Row 1 is saved, but the relay now asks only for numbers greater than 2. Parcel 1 is missing.",
      },
      scene: outboxScene(
        warehouse,
        {
          length: 17.8,
          still: 8,
          half: 9.1,
          totals: ["orders", "messages", "parcels", "skipped"],
          legend: ["row", "msg", "open", "line", "pause"],
          breaks: {},
          looks: [2.8, 6.5, 11.6, 13.9],
          waits: 8.8,
          orders: [
            { at: 0, ...earlier, commit: 5.9, sends: [], missing: 7.1, slide: 8.5 },
            { at: 0.7, ...later, sends: [{ take: 2.4, send: 2.9, land: 3.4, out: 4.1, door: 4.7 }], slide: 7.8 },
            { at: 9.1, ...earlier, commit: 4.1, sends: [{ take: 5.1, send: 5.6, land: 6.1, out: 6.2, door: 6.8 }] },
            { at: 9.8, ...later, sends: [{ take: 5.2, send: 5.8, land: 6.3, out: 6.4, door: 7 }] },
          ],
        },
        { sender: numbered, store: db(["orders"], orders, outbox) },
      ),
    },
  ],
  checked: "2026-12-26",
  sources: [
    { title: "microservices.io: Transactional outbox", url: "https://microservices.io/patterns/data/transactional-outbox.html" },
    {
      title: "AWS Prescriptive Guidance: Transactional outbox pattern",
      url: "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html",
    },
    {
      title: "Microsoft Azure Architecture Center: Idempotent Consumer pattern",
      url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/idempotent-consumer",
    },
    {
      title: "Oskar Dudycz: How Postgres sequences issues can impact your messaging guarantees",
      url: "https://event-driven.io/en/ordering_in_postgres_outbox/",
    },
    { title: "PostgreSQL: Transaction Isolation", url: "https://www.postgresql.org/docs/current/transaction-iso.html" },
    { title: "Gunnar Morling: Revisiting the Outbox Pattern", url: "https://www.morling.dev/blog/revisiting-the-outbox-pattern/" },
    {
      title: "subashthiruppathy, DEV Community: The Dual-Write Problem in Distributed Systems",
      url: "https://dev.to/subashthiruppathy_5e0f532/the-dual-write-problem-in-distributed-systems-implementing-the-transactional-outbox-pattern-in-19g3",
    },
    {
      title: "microservices.io: Handling duplicate messages using the Idempotent consumer pattern",
      url: "https://microservices.io/post/microservices/patterns/2020/10/16/idempotent-consumer.html",
    },
  ],
};

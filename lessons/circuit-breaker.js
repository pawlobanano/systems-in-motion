const buyers = {
  id: "buyers",
  kind: "clients",
  rail: true,
  label: { pl: "kupujący", en: "buyers" },
  about: { pl: "pytają o cenę dostawy albo o status zamówienia", en: "ask for a delivery price or for an order status" },
  rows: ["real", "backup"],
};
const service = {
  id: "service",
  kind: "desk",
  label: { pl: "serwis zamówień", en: "order service" },
  about: { pl: "każde żądanie zajmuje jedno z dwóch miejsc, aż dostanie odpowiedź", en: "each request holds one of the two places until it has its answer" },
  rows: ["taken", "outside"],
};
const breaker = {
  id: "breaker",
  kind: "breaker",
  of: "service",
  label: "breaker",
  about: { pl: "circuit breaker: kod w serwisie, przez który przechodzi każde wywołanie do przewoźnika", en: "circuit breaker: code in the service that each call to the carrier goes through" },
  rows: ["contact", "failed", "left"],
};
const carrier = {
  id: "carrier",
  kind: "carrier",
  label: { pl: "przewoźnik", en: "carrier" },
  mute: { pl: "milczy", en: "silent" },
  lazy: { pl: "zwleka", en: "slow" },
  about: { pl: "zewnętrzna firma: tylko ona zna prawdziwą cenę dostawy", en: "an outside company: only it knows the real delivery price" },
  rows: ["state", "hanging"],
};
const copy = (shape, letter, id = shape.id) => ({ ...shape, id, label: { pl: `kopia ${letter}`, en: `copy ${letter}` } });
const guard = (letter, id, of) => ({ ...breaker, id, of, label: `breaker ${letter}` });

const asks = { id: "buyers-service", from: "buyers", to: "service" };
const direct = { id: "service-carrier", from: "service", to: "carrier" };
const guarded = { id: "breaker-carrier", from: "breaker", to: "carrier" };

const day = { length: 18.8, price: [1.4, 3.8, 6, 10.2, 12.4], status: [0.6, 6.8, 13.8], silent: [3.4, Infinity] };

const trouble = [6, 17.2];

const traffic = {
  length: 21.5,
  price: [0.6, 4, 6.4, 7.2, 12, 12.8, 18, 18.6, 19.2],
  status: [9.2, 10, 13.6, 14.4],
  timeout: 3,
  start: { row: [true, true, true, true] },
  totals: ["waited", "needless"],
  legend: ["price", "status", "late", "timeout", "backup", "expired", "refused", "trial"],
};

const harms = {
  pl: "Liczą się dwie szkody: status czeka ponad sekundę, bo miejsca są zajęte, albo breaker odmawia, choć przewoźnik działa. Pokazują je dwie sumy nad sceną. Przy których ustawieniach są najmniejsze?",
  en: "Two kinds of harm count here: a status waits over a second because the places are taken, or the breaker refuses although the carrier works. The two totals above the scene show them. With which settings are they smallest?",
};

const tests = [
  {
    id: "places",
    pair: ["long", "long-breaker"],
    shape: "service",
    name: { pl: "Miejsca", en: "Places" },
    title: { pl: "Miejsca: co je chroni, gdy przewoźnik milczy", en: "Places: what protects them while the carrier is silent" },
    hint: { pl: "Kliknij, aby sprawdzić, co chroni miejsca.", en: "Click to test what protects the places." },
    label: { pl: "Sprawdź miejsca", en: "Test the places" },
    watch: {
      pl: ["Czerwony znak nad krążkiem: status czeka dłużej niż sekundę, bo oba miejsca są zajęte.", "W czasie ciszy metki przychodzą parami. Porównaj drugą parę: bez breakera zajmuje oba miejsca, a otwarty breaker jej odmawia."],
      en: ["A red sign over a disc: the status waits longer than one second, because both places are taken.", "During the silence the tags come in pairs. Compare the second pair: with no breaker it takes both places, and an open breaker refuses it."],
      when: [{ at: "service-late" }, [{ at: "breaker-refused" }, { at: "service-late.3" }, { at: "service-late" }]],
    },
    setting: { pl: "Co chroni miejsca", en: "What protects the places" },
    options: [
      {
        id: "long",
        name: { pl: "Timeout\n5 s", en: "Timeout\n5 s" },
        title: { pl: "Timeout 5 s, serwis bez breakera", en: "A timeout of 5 s, a service with no breaker" },
        alt: {
          pl: "Czekały wszystkie cztery statusy. Dwa stoją jeszcze przed serwisem, bo oba miejsca zajmują pytania do milczącego przewoźnika.",
          en: "All four statuses waited. Two still stand in front of the service, because requests to the silent carrier hold both places.",
        },
        bare: true,
        calls: { timeout: 5, still: 15.6 },
      },
      {
        id: "short",
        name: { pl: "Timeout\n3 s", en: "Timeout\n3 s" },
        title: { pl: "Timeout 3 s, serwis bez breakera", en: "A timeout of 3 s, a service with no breaker" },
        alt: {
          pl: "Krótszy timeout szybciej oddaje miejsca, ale każda para metek znów je zajmuje. Dwa z czterech statusów czekały ponad sekundę.",
          en: "A shorter timeout gives the places back sooner, but each pair of tags takes them again. Two of four statuses waited over a second.",
        },
        bare: true,
        calls: { still: 15.6 },
      },
      {
        id: "long-breaker",
        name: { pl: "5 s i\nbreaker", en: "5 s and\nbreaker" },
        title: { pl: "Timeout 5 s i breaker", en: "A timeout of 5 s and a breaker" },
        alt: {
          pl: "Dwa statusy czekały, zanim breaker się otworzył. Teraz przewoźnik działa, ale próba jeszcze trwa, więc nowa metka dostaje odmowę.",
          en: "Two statuses waited before the breaker opened. Now the carrier works, but the trial still runs, so a new tag is refused.",
        },
        calls: { timeout: 5, still: 19.5 },
      },
      {
        id: "short-breaker",
        name: { pl: "3 s i\nbreaker", en: "3 s and\nbreaker" },
        title: { pl: "Timeout 3 s i breaker", en: "A timeout of 3 s and a breaker" },
        alt: {
          pl: "Żaden status nie czekał ponad sekundę. Breaker odmówił niepotrzebnie raz, w czasie udanej próby, i znów przepuszcza wywołania.",
          en: "No status waited over a second. The breaker made one needless refusal, during the good trial, and lets calls pass again.",
        },
        calls: { still: 20.75 },
      },
    ],
    shared: { silent: trouble },
  },
  {
    id: "threshold",
    pair: ["one", "two"],
    shape: "breaker",
    name: { pl: "Próg", en: "Threshold" },
    title: { pl: "Próg: po ilu błędach breaker się otwiera", en: "Threshold: how many failures open the breaker" },
    hint: { pl: "Kliknij, aby sprawdzić próg breakera.", en: "Click to test the threshold of the breaker." },
    label: { pl: "Sprawdź próg", en: "Test the threshold" },
    watch: {
      pl: ["Pierwsza metka nie dostaje odpowiedzi, choć przewoźnik działa. Zobacz, czy ten jeden ✕ otwiera breaker.", "Potem przewoźnik milczy. Policz ✕ w rzędzie wyników, gdy styk się podnosi."],
      en: ["The first tag gets no answer, although the carrier works. See if this one ✕ opens the breaker.", "Then the carrier is silent. Count the ✕ in the row of results when the contact goes up."],
      when: [[{ at: "service-timeout", ring: "breaker" }, { at: "breaker-opens" }], [{ at: "breaker-again" }, { at: "breaker-opens" }]],
    },
    setting: { pl: "Kiedy breaker się otwiera", en: "When the breaker opens" },
    options: [
      {
        id: "one",
        name: { pl: "1 ✕\nz 4", en: "1 ✕\nof 4" },
        title: { pl: "Breaker otwiera się, gdy 1 z 4 ostatnich wyników to błąd", en: "The breaker opens when 1 of the last 4 results is a failure" },
        alt: {
          pl: "Breaker otworzył się po jednej zgubionej odpowiedzi. Żaden status nie czekał, ale cztery odmowy były niepotrzebne.",
          en: "The breaker opened after one lost reply. No status waited, but four refusals were needless.",
        },
        calls: { ratio: 0.25, still: 19.7 },
      },
      {
        id: "two",
        name: { pl: "2 ✕\nz 4", en: "2 ✕\nof 4" },
        title: { pl: "Breaker otwiera się, gdy 2 z 4 ostatnich wyników to błędy", en: "The breaker opens when 2 of the last 4 results are failures" },
        alt: {
          pl: "Breakera nie otworzyła zgubiona odpowiedź, tylko drugi ✕, już w ciszy. Żaden status nie czekał ponad sekundę, a niepotrzebna odmowa była jedna.",
          en: "Not the lost reply but the second ✕, in the silence, opened the breaker. No status waited over a second, and one refusal was needless.",
        },
        calls: { ratio: 0.5, still: 20.75 },
      },
      {
        id: "four",
        name: { pl: "4 ✕\nz 4", en: "4 ✕\nof 4" },
        title: { pl: "Breaker otwiera się, dopiero gdy wszystkie 4 ostatnie wyniki to błędy", en: "The breaker opens only when all of the last 4 results are failures" },
        alt: {
          pl: "Breaker otworzył się dopiero pod koniec ciszy, a wcześniej czekały dwa statusy. Przewoźnik już działa, ale przerwa trwa, więc trzy odmowy były niepotrzebne.",
          en: "The breaker opened only near the end of the silence, and two statuses had already waited. The carrier works again, but the wait time still runs, so three refusals were needless.",
        },
        calls: { ratio: 1, still: 19.7 },
      },
    ],
    shared: { silent: trouble, lost: [0.6] },
  },
  {
    id: "pause",
    pair: ["two", "twelve"],
    shape: "breaker",
    name: { pl: "Przerwa", en: "Wait" },
    title: { pl: "Przerwa: kiedy breaker pyta znowu", en: "Wait time: when the breaker asks again" },
    harms: {
      pl: "Źle dobrana przerwa szkodzi na dwa sposoby. Za krótka: breaker pyta za wcześnie, próba zawodzi, a kupujący, którego pytanie było próbą, czeka cały timeout. Za długa: breaker odmawia, choć przewoźnik już działa. Pokazują to dwie sumy nad sceną.",
      en: "A badly chosen wait time does harm in two ways. Too short: the breaker asks too early, the trial fails, and the buyer whose request was the trial waits for the whole timeout. Too long: the breaker refuses although the carrier works again. The two totals above the scene show this.",
    },
    watch: {
      pl: ["Przerwa 2 s: metka w przerywanej ramce czeka cały timeout, bo przewoźnik nadal milczy.", "Przerwa 6 s: próba zaczyna się tuż po powrocie przewoźnika, więc się udaje.", "Przerwa 12 s: u przewoźnika świeci się światło, a metki nadal dostają odmowę."],
      en: ["Wait time of 2 s: the tag in a dashed frame waits for the whole timeout, because the carrier is still silent.", "Wait time of 6 s: the trial starts just after the carrier is back, so it is good.", "Wait time of 12 s: the light of the carrier is on, and the tags are still refused."],
      when: [{ at: "breaker-trial+2.4", set: { pause: "two" } }, { at: "breaker-trial", set: { pause: "six" } }, { at: "breaker-needless", set: { pause: "twelve" } }],
    },
    setting: { pl: "Jak długo breaker odmawia", en: "How long the breaker refuses" },
    options: [
      {
        id: "two",
        name: { pl: "Przerwa\n2 s", en: "Wait\n2 s" },
        title: { pl: "Breaker odmawia przez 2 s, a potem czeka na próbę", en: "The breaker refuses for 2 s and then waits for a trial" },
        alt: {
          pl: "Pierwsza próba zawiodła, bo przyszła jeszcze w ciszy. Druga się udała, więc niepotrzebna odmowa była tylko jedna.",
          en: "The first trial failed, because it came during the silence. The second was good, so only one refusal was needless.",
        },
        calls: { pause: 2, still: 20.75 },
      },
      {
        id: "six",
        name: { pl: "Przerwa\n6 s", en: "Wait\n6 s" },
        title: { pl: "Breaker odmawia przez 6 s, a potem czeka na próbę", en: "The breaker refuses for 6 s and then waits for a trial" },
        alt: {
          pl: "Jedyna próba się udała, a niepotrzebna odmowa była jedna. Gdyby jednak przewoźnik milczał o sekundę dłużej, ta próba by zawiodła.",
          en: "The only trial was good, and one refusal was needless. But if the carrier were silent for one second more, this trial would fail.",
        },
        calls: { pause: 6, still: 20.75 },
      },
      {
        id: "twelve",
        name: { pl: "Przerwa\n12 s", en: "Wait\n12 s" },
        title: { pl: "Breaker odmawia przez 12 s, a potem czeka na próbę", en: "The breaker refuses for 12 s and then waits for a trial" },
        alt: {
          pl: "Żadna próba nie zawiodła, bo w ciszy żadnej nie było. Za to wszystkie trzy metki po powrocie przewoźnika dostały niepotrzebną odmowę.",
          en: "No trial failed, because there was none during the silence. But all three tags after the return of the carrier were refused needlessly.",
        },
        calls: { pause: 12, still: 19.7 },
      },
    ],
    shared: { silent: trouble, totals: ["failedTrials", "needless"], legend: ["price", "status", "timeout", "backup", "expired", "refused", "clock", "trial"] },
  },
  {
    id: "slow",
    pair: ["long", "short"],
    shape: "carrier",
    name: { pl: "Zwłoka", en: "Slow" },
    title: { pl: "Zwłoka przewoźnika: co chroni miejsca, gdy odpowiedź przychodzi późno", en: "A slow carrier: what protects the places when the answer comes late" },
    hint: { pl: "Kliknij, aby sprawdzić, co chroni miejsca, gdy przewoźnik zwleka.", en: "Click to test what protects the places when the carrier is slow." },
    label: { pl: "Sprawdź zwłokę", en: "Test slow answers" },
    harms: {
      pl: "Tu przewoźnik nie milczy, tylko zwleka: przez pewien czas odpowiada po 4,5 s, a nie po 1 s (liczby modelu). Liczą się dwie szkody: status czeka ponad sekundę albo kupujący dostaje stawkę zapasową zamiast prawdziwej ceny. Pokazują je dwie sumy nad sceną. Co chroni miejsca i ile to kosztuje?",
      en: "Here the carrier is not silent but slow: for some time it answers after 4.5 s, not after 1 s (model values). Two kinds of harm count: a status waits over a second, or a buyer gets a backup rate in place of the real price. The two totals above the scene show them. What protects the places, and what does it cost?",
    },
    watch: {
      pl: [
        "5 s i breaker: powolna odpowiedź też daje ✓, więc ten breaker się nie otwiera, a statusy stoją przed serwisem.",
        "3 s i breaker: żadna powolna odpowiedź nie zdąży przed timeoutem. Dwa ✕ otwierają breaker, a następne metki dostają odmowę (−).",
        "Limit 1: gniazdo przed breakerem ma jedną kropkę. Dopóki trwa wywołanie, gniazdo jest puste, a nowa metka dostaje odmowę (−).",
      ],
      en: [
        "5 s and breaker: a slow answer gives a ✓ too, so this breaker stays closed and the statuses wait outside.",
        "3 s and breaker: no slow answer comes before the timeout. Two ✕ open the breaker, and the next tags are refused (−).",
        "Limit 1: the socket in front of the breaker has one dot. While a call runs, the socket is empty, and a new tag is refused (−).",
      ],
      when: [{ at: "service-late", set: { slow: "long" } }, { at: "breaker-refused", set: { slow: "short" } }, { at: "service-limited.2", set: { slow: "limit" } }],
    },
    setting: { pl: "Co chroni miejsca, gdy przewoźnik zwleka", en: "What protects the places while the carrier is slow" },
    options: [
      {
        id: "long",
        name: { pl: "5 s i\nbreaker", en: "5 s and\nbreaker" },
        title: { pl: "Timeout 5 s i breaker: powolna odpowiedź zdąży", en: "A timeout of 5 s and a breaker: a slow answer comes in time" },
        alt: {
          pl: "Czekały wszystkie cztery statusy, a dwa jeszcze stoją przed serwisem. Breaker jest zamknięty, bo każde wywołanie kończy się dobrą odpowiedzią.",
          en: "All four statuses waited, and two still stand in front of the service. The breaker is closed, because each call ends with a good answer.",
        },
        calls: { timeout: 5, still: 15.6, legend: ["price", "status", "late", "timeout"] },
      },
      {
        id: "short",
        name: { pl: "3 s i\nbreaker", en: "3 s and\nbreaker" },
        title: { pl: "Timeout 3 s i breaker: powolna odpowiedź nie zdąży", en: "A timeout of 3 s and a breaker: a slow answer comes too late" },
        alt: {
          pl: "Dwa timeouty otworzyły breaker i żaden status nie czekał ponad sekundę. Cztery metki dostały stawkę zapasową: w tym ruchu tyle samo co bez breakera.",
          en: "Two timeouts opened the breaker, and no status waited over a second. Four tags got a backup rate: in this traffic as many as with no breaker.",
        },
        calls: { still: 14.5 },
      },
      {
        id: "limit",
        name: { pl: "5 s, breaker\ni limit 1", en: "5 s, breaker\nand limit 1" },
        title: { pl: "Timeout 5 s, breaker i limit (bulkhead): jedno wywołanie naraz", en: "A timeout of 5 s, a breaker and a limit (bulkhead): one call at a time" },
        alt: {
          pl: "Wywołania zajmują najwyżej jedno miejsce, więc żaden status nie czekał. Trzy metki dostały stawkę zapasową, w tym jedna, gdy przewoźnik był jeszcze szybki.",
          en: "Calls hold at most one place, so no status waited. Three tags got a backup rate, one of them while the carrier was still quick.",
        },
        calls: { timeout: 5, atOnce: 1, still: 14.5, legend: ["price", "status", "late", "timeout", "backup", "limit", "refused"] },
      },
    ],
    shared: {
      price: [0.6, 3.8, 4.4, 6.4, 7.8, 11.4, 13, 18, 19.2],
      slow: trouble,
      drag: 4.5,
      start: {},
      totals: ["waited", "backup"],
      harm: ["backup"],
    },
  },
];

const hands = { service: tests[0], breaker: tests[1], carrier: tests[3] };

function hand({ id }, test) {
  const other = hands[id];
  return other && id !== test.shape ? { set: { test: other.id }, hint: other.hint, label: other.label } : undefined;
}

const lab = {
  controls: [
    { id: "test", kind: "segments", start: "places", name: { pl: "Sprawdź", en: "Test" }, title: { pl: "Co sprawdzasz", en: "What you test" }, options: tests },
    ...tests.map(({ id, setting, options }) => ({ id, kind: "segments", of: "test", start: options[0].id, title: setting, options })),
  ],
  widest: { test: "places", places: "short-breaker" },
  step(values) {
    const test = tests.find(({ id }) => id === values.test);
    const option = test.options.find(({ id }) => id === values[test.id]);
    const shapes = option.bare ? [buyers, service, carrier] : [buyers, service, breaker, carrier];
    return {
      chapter: "experiment",
      title: { pl: "Kiedy breaker pomaga?", en: "When does a breaker help?" },
      lead: option.title,
      body: {
        pl: [
          (test.harms ?? harms).pl,
          "Wybierz test, a potem sprawdź po kolei jego ustawienia. W jednym teście żądania i przewoźnik zachowują się zawsze tak samo, więc o różnicy decyduje tylko ustawienie. Włącz pauzę i wybierz ustawienie, a od razu zobaczysz jego wynik.",
        ],
        en: [
          (test.harms ?? harms).en,
          "Choose a test, then try its settings one by one. Inside a test the requests and the carrier always behave the same, so only the setting makes the difference. Pause, then choose a setting, and you see its result at once.",
        ],
      },
      watch: test.watch,
      note: "testing",
      alt: option.alt,
      scene: {
        entities: shapes.map((entity) => ({ ...entity, hand: hand(entity, test), tested: entity.id === test.shape })),
        links: [asks, option.bare ? direct : guarded],
        calls: { ...traffic, ...test.shared, ...option.calls },
      },
    };
  },
};

export default {
  id: "circuit-breaker",
  lab,
  names: {
    buyers: { pl: "kupując\\p{L}+", en: "buyers?" },
    service: { pl: "serwis\\p{L}*( zamówień)?", en: "(order )?service" },
    breaker: { pl: "(circuit )?breaker\\p{L}*", en: "(circuit )?breaker" },
    carrier: { pl: "przewoźni\\p{L}+", en: "carrier" },
  },
  title: "Circuit breaker",
  trouble: { pl: "Milczący dostawca blokuje cały serwis.", en: "A silent supplier blocks the whole service." },
  summary: {
    pl: "Jak serwis przestaje czekać na milczącego dostawcę i jak sprawdza, czy ten już wrócił.",
    en: "How a service stops waiting for a silent supplier, and how it finds out that the supplier is back.",
  },
  words: "bezpiecznik, wyłącznik, fail fast, kaskada awarii, cascading failures, ponawianie, ponowienie, retry",
  minutes: 13,
  level: { pl: "Średni", en: "Intermediate" },
  steps: [
    {
      short: { pl: "Cisza", en: "Silence" },
      chapter: "problem",
      title: { pl: "Milczący przewoźnik blokuje też pytania o status", en: "A silent carrier also blocks status requests" },
      body: {
        pl: [
          "Kupujący pyta serwis zamówień o cenę dostawy albo o status zamówienia. Status jest w bazie serwisu, a cenę zna tylko przewoźnik, czyli zewnętrzna firma. Każde żądanie zajmuje w serwisie miejsce: wątek, połączenie albo pamięć. Oddaje je dopiero z odpowiedzią.",
          "Gdy przewoźnik szybko zwraca błąd, miejsce zaraz się zwalnia. Gdy milczy, wywołanie czeka aż do timeoutu. Kiedy takich wywołań zbierze się tyle, ile jest miejsc, czeka także pytanie o status. Po timeoucie kod serwisu podaje stawkę zapasową, czyli stałą cenę z ustawień sklepu.",
        ],
        en: [
          "A buyer asks the order service for a delivery price or for an order status. The status is in the service's own database, but only the carrier, an outside company, knows the price. Each request holds a place in the service: a thread, a connection or memory. It gives the place back only with its answer.",
          "When the carrier quickly returns an error, the place is soon free. When it is silent, the call waits until the timeout. When as many calls wait as there are places, a request for a status waits too. After the timeout, the service's code gives a backup rate, a fixed price from the shop's settings.",
        ],
      },
      takeaway: {
        pl: "Wywołanie bez odpowiedzi trzyma miejsce do timeoutu. Gdy miejsc zabraknie, czekają nawet żądania bez udziału przewoźnika.",
        en: "A call with no answer holds its place until the timeout. When no place is left, requests that do not need the carrier wait too.",
      },
      watch: {
        pl: [
          "Metka to pytanie o cenę dostawy, krążek to pytanie o status zamówienia.",
          "Pasek przed metką to czas do timeoutu. Dopóki wywołanie trwa, jego kropka leży przy okienku przewoźnika.",
          "Krążek nigdy nie wysyła kropki, a i tak staje przed serwisem.",
          "Metka z ciężarówką to cena od przewoźnika, metka ze sklepem to stawka zapasowa.",
        ],
        en: [
          "A tag is a request for a delivery price, a disc is a request for an order status.",
          "The bar in front of a tag is the time to the timeout. While the call runs, its dot lies at the hatch of the carrier.",
          "A disc never sends a dot, and still it has to stand in front of the service.",
          "A tag with a truck is a price from the carrier, a tag with a shop is a backup rate.",
        ],
        when: [null, { at: "service-full" }, { at: "service-late" }, { at: "service-timeout+1.2", ring: "buyers" }],
      },
      proof: [
        {
          claim: {
            pl: "Żądanie, które czeka, może trzymać pamięć, wątek albo połączenie. Gdy ich zabraknie, zawodzą też niepowiązane części systemu, które ich potrzebują.",
            en: "A blocked request can hold memory, a thread or a connection. When these run out, unrelated parts of the system that need them can fail too.",
          },
          quote: "These blocked requests might hold critical system resources, such as memory, threads, and database connections. This problem can exhaust resources, which might fail other unrelated parts of the system that need to use the same resources.",
          source: 1,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Usługa, która nie działa, zwykle szybko zwraca błąd. Powolna jest gorsza: wątek czeka aż do timeoutu.",
            en: "A service that is down typically returns an error fast. A slow one is worse: the thread waits until the timeout.",
          },
          quote: "When services are down they typically fail fast with errors like ECONNREFUSED and ECONNRESET which can be rescued in code. However, slow resources fail slowly. The thread serving the request blocks until it hits the timeout for the slow resource.",
          source: 2,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Gdy wielu czeka na dostawcę, który nie odpowiada, może zabraknąć zasobów, a awaria przenosi się na kolejne systemy.",
            en: "When many callers wait for a supplier that does not respond, resources can run out, and the failure spreads to other systems.",
          },
          quote: "What's worse if you have many callers on a unresponsive supplier, then you can run out of critical resources leading to cascading failures across multiple systems.",
          source: 0,
          part: 1,
        },
      ],
      note: "silence",
      alt: {
        pl: "Dwa pytania o cenę czekają na milczącego przewoźnika i zajmują oba miejsca. Pytanie o status stoi przed serwisem, choć przewoźnika nie potrzebuje.",
        en: "Two price requests wait for the silent carrier and hold both places. A status request stands in front of the service, although it does not need the carrier.",
      },
      scene: {
        entities: [buyers, service, carrier],
        links: [asks, direct],
        calls: { ...day, still: 8.2, totals: ["real", "backup", "waited"], legend: ["price", "status", "late", "timeout", "backup", "expired"] },
      },
    },
    {
      short: "Breaker",
      chapter: "solution",
      title: { pl: "Otwarty circuit breaker odmawia od razu", en: "An open circuit breaker refuses at once" },
      body: {
        pl: [
          "Circuit breaker to kod w serwisie zamówień, przez który przechodzi każde wywołanie do przewoźnika. Zamknięty (closed) przepuszcza je jak zamknięty styk w obwodzie elektrycznym. Wynik zna dopiero wtedy, gdy wywołanie się skończy, dlatego samo wywołanie musi mieć timeout.",
          "Breaker patrzy tylko na ostatnie wyniki. Gdy jest ich dość, a udział błędów osiągnie próg, tutaj połowę, breaker się otwiera (open). Nowe wywołanie nie idzie wtedy do przewoźnika, tylko od razu kończy się błędem (fail fast). Kod serwisu wokół breakera zamienia ten błąd na stawkę zapasową (fallback).",
        ],
        en: [
          "A circuit breaker is code in the order service that each call to the carrier goes through. Closed, it lets the calls pass, like a closed contact in an electric circuit. It knows a result only when a call ends, so the call itself must have a timeout.",
          "The breaker looks only at the recent results. When there are enough of them and the share of failures reaches the threshold, here one half, the breaker opens. A new call then does not go to the carrier but fails at once (fail fast). The service's code around the breaker turns this error into the backup rate (fallback).",
        ],
      },
      takeaway: {
        pl: "Gdy wyników jest dość, a udział błędów osiągnie próg, breaker się otwiera. Nowe wywołania od razu dostają błąd.",
        en: "When there are enough recent results and the share of failures reaches the threshold, the breaker opens. New calls do not wait: they get an error at once.",
      },
      watch: {
        pl: [
          "Znak ✕ trafia do rzędu wyników dopiero wtedy, gdy pasek jest pusty.",
          "Pierwszy ✕ nie rusza styku. Drugi wypycha najstarszy wynik i przy dwóch ✕ z czterech styk się podnosi.",
          "Nowa metka dostaje znak − i od razu stawkę zapasową, a stara w drugim miejscu dalej czeka.",
          "Porównaj ostatni krążek z krokiem 1: teraz wchodzi bez czekania.",
        ],
        en: [
          "A ✕ goes into the row of results only when the bar is empty.",
          "The first ✕ does not move the contact. The second pushes out the oldest result, and with two ✕ of four the contact goes up.",
          "A new tag gets a − and at once a backup rate, while the old tag in the other place still waits.",
          "Compare the last disc with step 1: here it goes in with no wait.",
        ],
        when: [{ at: "service-timeout", ring: "breaker" }, { at: "breaker-opens" }, { at: "breaker-refused" }, { at: "breaker-refused+1.8", ring: "service" }],
      },
      proof: [
        {
          claim: {
            pl: "Breaker owija chronione wywołanie i liczy błędy. Gdy dojdą do progu, otwiera się, a kolejne wywołania dostają błąd i nie trafiają do dostawcy.",
            en: "A breaker wraps the protected call and counts failures. At the threshold it opens, and further calls get an error without a call to the supplier.",
          },
          quote: "You wrap a protected function call in a circuit breaker object, which monitors for failures. Once the failures reach a certain threshold, the circuit breaker trips, and all further calls to the circuit breaker return with an error, without the protected call being made at all.",
          source: 0,
          part: ["takeaway", 0, 1],
        },
        {
          claim: {
            pl: "Breaker może wykryć timeout i policzyć go jako błąd. Gdy timeoutów jest za dużo, obwód się otwiera.",
            en: "A breaker can detect a timeout and count it as a failure. When there are too many timeouts, the circuit opens.",
          },
          quote: "If the payment service times out, the circuit breaker can detect the timeout and track the failure. If the timeouts exceed a specified threshold, the application opens the circuit.",
          source: 3,
          part: 0,
        },
        {
          claim: {
            pl: "Resilience4j patrzy tylko na ostatnie wyniki: N ostatnich wywołań albo wywołania z ostatnich N sekund.",
            en: "Resilience4j looks only at the recent results: the last N calls, or the calls of the last N seconds.",
          },
          quote: "The count-based sliding window aggregrates the outcome of the last N calls. The time-based sliding window aggregrates the outcome of the calls of the last N seconds.",
          source: 4,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Resilience4j liczy udział błędów dopiero wtedy, gdy ma ustaloną najmniejszą liczbę wywołań.",
            en: "Resilience4j calculates the failure rate only after a minimum number of calls.",
          },
          quote: "Configures the minimum number of calls which are required (per sliding window period) before the CircuitBreaker can calculate the error rate or slow call rate.",
          source: 4,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Breaker otwiera się, gdy udział błędów jest równy progowi albo większy. W Resilience4j próg to domyślnie 50%.",
            en: "The breaker opens when the failure rate is equal to or greater than the threshold. The default threshold of Resilience4j is 50%.",
          },
          quote: "When the failure rate is equal or greater than the threshold the CircuitBreaker transitions to open and starts short-circuiting calls.",
          source: 4,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Sam breaker nie wystarcza: kod, który go używa, musi zdecydować, co zrobić z jego błędem.",
            en: "A breaker alone is not enough: the code that uses it must decide what to do with its error.",
          },
          quote: "Breakers on their own are valuable, but clients using them need to react to breaker failures.",
          source: 0,
          part: 1,
        },
      ],
      note: "opens",
      alt: {
        pl: "Połowa ostatnich wyników to błędy, więc breaker jest otwarty. Nowe pytanie o cenę od razu dostaje odmowę, a starsze dalej czeka na swój timeout.",
        en: "Half of the last results are failures, so the breaker is open. A new price request is refused at once, and an older one still waits for its timeout.",
      },
      scene: {
        entities: [buyers, service, breaker, carrier],
        links: [asks, guarded],
        calls: { ...day, still: 12.8, opening: 0.4, start: { row: [true, true] }, totals: ["real", "backup", "waited"], legend: ["price", "status", "late", "timeout", "backup", "expired", "refused", "clock"] },
      },
    },
    {
      short: { pl: "Próba", en: "Trial" },
      chapter: "solution",
      title: { pl: "Jedno prawdziwe żądanie sprawdza przewoźnika", en: "One real request tests the carrier" },
      body: {
        pl: [
          "Otwarty breaker odmawia przez ustaloną przerwę, ale jej koniec jeszcze go nie zamyka. Następne pytanie o cenę idzie do przewoźnika jako próba: to stan half-open. Próbą jest żądanie prawdziwego kupującego. Gdy przewoźnik nadal milczy, ten kupujący czeka cały timeout, a pozostali od razu dostają stawkę zapasową.",
          "Tutaj decyduje jedna próba: nieudana otwiera breaker na kolejną przerwę, a udana go zamyka. Breaker nie naprawia przewoźnika, tylko wysyła mu mniej wywołań. O jego powrocie dowiaduje się dopiero z następnej próby. Do tego czasu sklep niepotrzebnie podaje stawkę zapasową.",
        ],
        en: [
          "An open breaker refuses for a set wait time, but the end of this time does not close it yet. The next price request goes to the carrier as a trial: this state is half-open. The trial is the request of a real buyer. If the carrier is still silent, this buyer waits for the whole timeout, and the others get the backup rate at once.",
          "Here one trial decides: a failed one opens the breaker for one more wait time, and a good one closes it. The breaker does not repair the carrier, it only sends it fewer calls. It learns that the carrier is back only from the next trial. Until then the shop gives needless backup rates.",
        ],
      },
      takeaway: {
        pl: "Po przerwie breaker przepuszcza na próbę prawdziwe żądania, tutaj jedno. Udana próba go zamyka, a nieudana znów otwiera.",
        en: "After the wait time, the breaker lets real requests through as a trial, here one. A good trial closes the breaker, a failed one opens it for one more wait time.",
      },
      watch: {
        pl: [
          "Zegar jest pusty, a styk się nie rusza. Czeka na następną metkę.",
          "Przerywana ramka to próba: jeszcze nic nie wiadomo.",
          "U przewoźnika zapala się światło, a styk dalej jest podniesiony.",
          "Po udanej próbie styk opada, a rząd wyników zaczyna od zera.",
        ],
        en: [
          "The clock is empty, and the contact does not move. It waits for the next tag.",
          "A dashed frame marks the trial: nothing is decided yet.",
          "The light of the carrier goes on, and the contact is still up.",
          "After a good trial the contact comes down, and the row of results starts from zero.",
        ],
        when: [{ at: "start+0.8", ring: "breaker" }, { at: "breaker-trial" }, { at: "carrier-answers" }, { at: "breaker-closes" }],
      },
      proof: [
        {
          claim: {
            pl: "W Resilience4j breaker domyślnie przechodzi do stanu half-open dopiero z następnym wywołaniem, nawet gdy przerwa już minęła.",
            en: "By default, a Resilience4j breaker moves to half-open only with the next call, even when the wait time is already over.",
          },
          quote: "Whereas, if set to false the transition to HALF_OPEN only happens if a call is made, even after waitDurationInOpenState is passed.",
          source: 4,
          part: 0,
        },
        {
          claim: {
            pl: "Semian, biblioteka Shopify, sprawdza usługę prawdziwym żądaniem, a nie osobnym testem.",
            en: "Semian, the library of Shopify, tests the service with a real request, not with a special test call.",
          },
          quote: "It does this by letting a real request through.",
          source: 5,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Dopóki próby się nie skończą, Resilience4j od razu odrzuca pozostałe wywołania.",
            en: "Until the trials end, Resilience4j rejects all other calls at once.",
          },
          quote: "Further calls are rejected with a CallNotPermittedException, until all permitted calls have completed.",
          source: 4,
          part: 0,
        },
        {
          claim: {
            pl: "We wzorcu Microsoftu breaker zamyka się po ustalonej liczbie udanych prób z rzędu, a jedna nieudana od razu go otwiera. W tej scenie wystarcza jedna udana.",
            en: "In Microsoft's pattern, the breaker closes after a set number of good trials in a row, and one failed trial opens it at once. In this scene one good trial is enough.",
          },
          quote: "The circuit breaker reverts to the Closed state after a specified number of successful, consecutive operation invocations. If any invocation fails, the circuit breaker enters the Open state immediately and the success counter resets the next time it enters the Half-Open state.",
          source: 1,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Dostawca może potrzebować pomocy z zewnątrz, na przykład restartu albo naprawy sieci. Breaker go nie naprawia.",
            en: "The supplier may need help from outside, for example a restart or a repair of the network. The breaker does not repair it.",
          },
          quote: "System recovery is based on external operations, such as restoring or restarting a failed component or repairing a network connection.",
          source: 1,
          part: 1,
        },
        {
          claim: {
            pl: "Otwarty breaker chroni wywołującego przed czekaniem na timeout, a dostawcę przed dodatkowym ruchem.",
            en: "An open breaker saves the caller the wait for a timeout, and it puts no load on the supplier.",
          },
          quote: "You avoid waiting on timeouts for the client, and a broken circuit avoids putting load on a struggling server.",
          source: 0,
          part: 1,
        },
        {
          claim: {
            pl: "Breaker, który długo jest otwarty, może zwracać błędy także wtedy, gdy przyczyna awarii już zniknęła.",
            en: "A breaker that stays open for a long time can return errors even after the cause of the failure is gone.",
          },
          quote: "For example, if the circuit breaker remains in the Open state for a long period, it can raise exceptions even if the reason for the failure is resolved.",
          source: 1,
          part: 1,
        },
      ],
      note: "trial",
      alt: {
        pl: "Przewoźnik już działa, ale breaker jeszcze o tym nie wie. Pytanie o cenę dostaje odmowę, a potem stawkę zapasową.",
        en: "The carrier works again, but the breaker does not know it yet. A price request is refused and then gets the backup rate.",
      },
      scene: {
        entities: [buyers, service, breaker, carrier],
        links: [asks, guarded],
        calls: {
          length: 19.2,
          still: 9.8,
          price: [1.6, 3.4, 9.4, 11.2, 14.4, 16.6],
          status: [],
          silent: [0, 8],
          start: { row: [true, true, false, false], open: 0.8 },
          totals: ["real", "backup", "needless"],
          legend: ["price", "timeout", "backup", "expired", "refused", "clock", "trial"],
        },
      },
    },
    {
      short: { pl: "Dwie kopie", en: "Two copies" },
      chapter: "failure",
      title: { pl: "Breaker zna tylko wywołania swojej kopii", en: "A breaker knows only the calls of its own copy" },
      body: {
        pl: [
          "Serwis zamówień działa teraz w dwóch kopiach i każda ma własny breaker. Żądania trafiają do kopii po kolei. Gdy przewoźnik milczy, kopia A pyta go dwa razy. Kopia B pyta tylko raz, bo dostała też pytanie o status.",
          "Breaker A ma dwa błędy w czterech wynikach, więc się otwiera. Breaker B ma jeden i zostaje zamknięty. Potem przewoźnik znowu działa, ale kopia A dalej podaje stawkę zapasową, a kopia B już prawdziwą cenę. Kopia A sprawdzi przewoźnika dopiero po swojej przerwie.",
        ],
        en: [
          "The order service now runs in two copies, and each has its own breaker. The requests go to the copies in turn. While the carrier is silent, copy A asks it twice. Copy B asks only once, because it also got a request for a status.",
          "Breaker A has two failures in four results, so it opens. Breaker B has one and stays closed. Then the carrier works again, but copy A still gives the backup rate, and copy B already gives a real price. Copy A tests the carrier only after its own wait time.",
        ],
      },
      takeaway: {
        pl: "Otwarty breaker nie znaczy, że przewoźnik nie działa. Znaczy, że ta kopia niedawno widziała dość błędów.",
        en: "An open breaker does not mean that the carrier is down. It means that this copy saw enough failures a short time ago.",
      },
      names: {
        "service-b": { pl: "kopia B", en: "copy B" },
        service: { pl: "kopia A", en: "copy A" },
        "breaker-b": { pl: "breaker B", en: "breaker B" },
        breaker: { pl: "breaker A", en: "breaker A" },
        carrier: { pl: "przewoźni\\p{L}+", en: "carrier" },
      },
      watch: {
        pl: [
          "Gdy przewoźnik milczy, kopia A dostaje dwie metki, a kopia B krążek i metkę.",
          "Porównaj oba rzędy wyników: dwa ✕ w A, jeden ✕ w B.",
          "Przewoźnik działa, a dwie takie same metki dostają różne odpowiedzi.",
        ],
        en: [
          "While the carrier is silent, copy A gets two tags, and copy B gets a disc and a tag.",
          "Compare the two rows of results: two ✕ in A, one ✕ in B.",
          "The carrier works, and two equal tags get different answers.",
        ],
        when: [{ at: "start+4", ring: "service" }, { at: "service-b-timeout", ring: "breaker-b" }, { at: "breaker-needless" }],
      },
      proof: [
        {
          claim: {
            pl: "W Semian stan breakera należy do jednego procesu i procesy na tym samym serwerze go nie dzielą.",
            en: "In Semian, the state of the breaker belongs to one worker process, and the processes on one server do not share it.",
          },
          quote: "The state of the circuit breaker is local to the worker and is not shared across all workers on a server.",
          source: 2,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Breaker w .NET z Polly działa osobno na każdym podzie albo maszynie. Tam, gdzie ruch jest wyraźnie mniejszy, może się rzadko otwierać.",
            en: "A breaker in .NET with Polly works separately on each pod or machine. Where the traffic is much lower, it may rarely open.",
          },
          quote: "Circuit Breaker policies in .NET with Polly operate at the individual pod or machine level and assume a reasonably balanced load. If some pods receive disproportionately low traffic, the circuit breaker on those pods may rarely activate, leading to low overall coverage.",
          source: 6,
          part: ["takeaway", 0, 1],
        },
        {
          claim: {
            pl: "Breaker, który długo jest otwarty, może zwracać błędy także wtedy, gdy przyczyna awarii już zniknęła.",
            en: "A breaker that stays open for a long time can return errors even after the cause of the failure is gone.",
          },
          quote: "For example, if the circuit breaker remains in the Open state for a long period, it can raise exceptions even if the reason for the failure is resolved.",
          source: 1,
          part: ["takeaway", 1],
        },
      ],
      note: "copies",
      alt: {
        pl: "Przewoźnik działa. Breaker kopii A widział dwa błędy i odmawia. Breaker kopii B widział jeden i przepuszcza, więc kupujący dostają dwie różne ceny.",
        en: "The carrier works. The breaker of copy A saw two failures and refuses. The breaker of copy B saw one and lets calls pass, so buyers get two different prices.",
      },
      scene: {
        entities: [buyers, copy(service, "A"), guard("A", "breaker", "service"), copy(service, "B", "service-b"), guard("B", "breaker-b", "service-b"), carrier],
        links: [asks, { id: "buyers-service-b", from: "buyers", to: "service-b" }, guarded, { id: "breaker-b-carrier", from: "breaker-b", to: "carrier" }],
        calls: {
          length: 14.8,
          still: 12.7,
          opening: 0.4,
          price: [0.8, 2.4, 3.2, 9.8, 11],
          status: [1.6],
          silent: [0, 9],
          start: { row: [true, true, true, true] },
          totals: ["real", "backup", "needless"],
          legend: ["price", "status", "timeout", "backup", "expired", "refused", "clock"],
        },
      },
    },
  ],
  checked: "2026-12-26",
  sources: [
    { title: "Martin Fowler: Circuit Breaker", url: "https://martinfowler.com/bliki/CircuitBreaker.html" },
    { title: "Microsoft Azure Architecture Center: Circuit Breaker pattern", url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker" },
    { title: "Shopify: Semian README", url: "https://github.com/Shopify/semian" },
    { title: "AWS Prescriptive Guidance: Circuit breaker pattern", url: "https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/circuit-breaker.html" },
    { title: "Resilience4j: CircuitBreaker", url: "https://resilience4j.readme.io/docs/circuitbreaker" },
    { title: "Shopify Engineering: Your Circuit Breaker is Misconfigured", url: "https://shopify.engineering/circuit-breaker-misconfigured" },
    { title: ".NET Blog: Circuit Breaker Policy Fine-tuning Best Practice", url: "https://devblogs.microsoft.com/dotnet/circuit-breaker-policy-finetuning-best-practice/" },
  ],
};

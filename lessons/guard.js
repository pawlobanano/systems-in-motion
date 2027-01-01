import { lab } from "./guard-lab.js";
import { app, asking, bilingual, database, guard, links, open, pages, resting, sorting, speaking } from "./guard-shapes.js";

export default {
  id: "guard",
  lab,
  names: {
    pages: { pl: "stron\\p{L}*", en: "pages" },
    guard: { pl: "strażni\\p{L}+|szlaban", en: "guard|barrier" },
    app: { pl: "aplikacj\\p{L}+", en: "application" },
    db: { pl: "baz[aąeęyo]|bazie", en: "database" },
  },
  title: { pl: "Strażnik przed aplikacją", en: "A guard in front of the application" },
  trouble: { pl: "To samo stado, a aplikacji nie zmienisz.", en: "Same herd, but you cannot change the app." },
  summary: {
    pl: "Jak zatrzymać thundering herd przed aplikacją, której nie możesz zmienić, na przykładzie programu Anicetus.",
    en: "How to stop a thundering herd in front of an application that you cannot change, with Anicetus as the example.",
  },
  words: "single-flight, request collapsing, Retry-After, 503",
  minutes: 12,
  level: { pl: "Średni", en: "Intermediate" },
  steps: [
    {
      short: { pl: "Wiadomość", en: "Message" },
      chapter: "problem",
      title: { pl: "Jedna wiadomość budzi wszystkie strony naraz", en: "One message wakes all pages at once" },
      body: {
        pl: [
          "„Bestsellery dziś” to lista z poprzedniej lekcji. Teraz sklep wycofuje produkt z pierwszego miejsca. Aplikacja usuwa listę z cache i wysyła do wszystkich otwartych stron jedną wiadomość: lista się zmieniła. Każda od razu prosi o nową.",
          "Nic nie wygasło i nikt nowy nie przyszedł, a baza dostaje tyle takich samych zapytań, ile jest otwartych stron. To też thundering herd, ale wywołał go sam sklep. Starej listy nie można podać, bo jest na niej wycofany produkt. Jeśli możesz zmienić aplikację, najpierw wstaw nową listę do cache, potem wyślij wiadomość.",
        ],
        en: [
          "“Bestsellers today” is the list from the lesson before. Now the shop withdraws the product in first place. The application removes the list from the cache and sends one message to all open pages: the list has changed. Each page asks for the new one at once.",
          "Nothing expired and nobody new came, but the database gets the same query once for each open page. This is a thundering herd too, but here the shop itself starts it. The old list is no help, because the withdrawn product is on it. If you can change the application, put the new list into the cache first, and only then send the message.",
        ],
      },
      takeaway: {
        pl: "Wiadomość wysłana do wszystkich naraz może zamienić każdą otwartą stronę w to samo zapytanie do bazy.",
        en: "A message sent to everyone at once can turn each open page into the same query to the database.",
      },
      watch: {
        pl: [
          "Najpierw lista znika z aplikacji. Potem wychodzi z niej jedna koperta i przy stronach robi się z niej sześć.",
          "Podia na stronach szarzeją: strony wiedzą, że ich lista jest stara. Dopiero wtedy pytają.",
          "Policz kartki przy bazie: dwie są w środku, a cztery czekają. Wszystkie są takie same.",
          "Krążek z koszykiem to zamówienie. Nie potrzebuje listy, a stoi za nimi.",
        ],
        en: [
          "First the list leaves the application. Then one envelope comes out of it, and at the pages it becomes six.",
          "The podiums on the pages turn grey: the pages know that their list is old. Only then do they ask.",
          "Count the cards at the database: two are inside and four wait. They are all the same.",
          "The disc with a cart is an order. It does not need the list, and it stands behind them.",
        ],
        when: [{ at: "app-told+1.0" }, { at: "pages-called" }, { at: "db-crowd" }, { at: "db-delayed" }],
      },
      proof: [
        {
          claim: {
            pl: "Przykład z Discorda: jedno ogłoszenie dla wszystkich, ludzie otwierają aplikację i mnóstwo ruchu trafia do bazy.",
            en: "An example by Discord: one announcement to everyone, people open the app, and tons of traffic go to the database.",
          },
          quote: "Let’s imagine a big announcement on a large server that notifies @everyone: users are going to open the app and read the message, sending tons of traffic to the database.",
          source: 4,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "W Turbo for Rails jedna wiadomość sprawia, że wszyscy podłączeni klienci ładują stronę od nowa.",
            en: "In Turbo for Rails, one broadcast makes all subscribed clients reload the page.",
          },
          quote: "You can broadcast \"page refresh\" stream actions. This will make subscribed clients reload the page.",
          source: 5,
          part: 0,
        },
      ],
      note: "message",
      alt: {
        pl: "Sześć stron zapytało naraz o tę samą listę. Dwa zapytania trwają, cztery czekają, a zamówienie stoi za nimi.",
        en: "Six pages asked for the same list at once. Two queries run, four wait, and an order stands behind them.",
      },
      scene: {
        entities: [pages, app, database],
        links: open,
        barrier: { changes: [0.8], orders: [4], length: 13.6, still: 6.7, totals: ["reached", "asked", "delayed"], legend: ["told", "wants", "stale", "order", "tardy"] },
      },
    },
    {
      short: { pl: "Strażnik", en: "Guard" },
      chapter: "solution",
      title: { pl: "Strażnik przepuszcza jedno żądanie, resztę obsłuży cache aplikacji", en: "The guard lets one request pass, the application cache serves the rest" },
      body: {
        pl: [
          "Przed aplikacją, której nie możesz zmienić, staje strażnik. Przepuszcza jedno żądanie i opuszcza szlaban przed resztą. Gdy odpowiedź wraca, podnosi go, a reszta sama idzie po listę. Warunek: aplikacja zapisuje ją we wspólnym cache swoich kopii, zanim odpowie.",
          "Strażnik też łączy żądania (request coalescing), ale nie podaje odpowiedzi. Jest zbędny, gdy robi to CDN, Varnish albo sama aplikacja. Przydaje się, gdy nie chcesz usuwać listy z jeszcze jednego cache. Taki jest Anicetus (autor: Rafael Dantas Justo). Domyślnie zaczyna po 1000 takich żądań, a zatrzymane odsyła z kodem 503.",
        ],
        en: [
          "A guard stands in front of an application that you cannot change. It lets one request pass and puts the barrier down in front of the rest. When the answer comes back, the barrier goes up, and the rest go for the list themselves. The condition: before it answers, the application stores the list in a cache that all its copies share.",
          "The guard also does request coalescing, but it gives no answer itself. You need no guard if a CDN, Varnish or the application itself already does this. A guard is useful when you do not want a second copy of the list outside the application that somebody has to remove too. Anicetus is such a guard (author: Rafael Dantas Justo). By default it starts only after 1000 such requests, and it sends the stopped ones away with a 503.",
        ],
      },
      takeaway: {
        pl: "Strażnik nie ma odpowiedzi. Daje jej czas, żeby trafiła do cache aplikacji. Bez tego cache to samo stado idzie do bazy później.",
        en: "The guard has no answer. It gives the application time to put the answer into its cache. Without that cache, the same herd comes later.",
      },
      watch: {
        pl: [
          "Jedna kartka przechodzi, a szlaban opada przed pięcioma. Nadal mają „?”, bo strażnik nic im nie daje.",
          "Lista staje w aplikacji. Szlaban idzie w górę dopiero wtedy, gdy odpowiedź mija strażnika.",
          "Pięć kartek idzie dalej i zawraca przy cache już z listą. Żadna nie trafia do bazy.",
          "Gdy wszystkie strony są już białe, porównaj dwie sumy: do aplikacji doszło 6 żądań, a do bazy 1 zapytanie.",
        ],
        en: [
          "One card passes, and the barrier comes down in front of five. They still have “?”, because the guard gives them nothing.",
          "The list stands in the application. The barrier goes up only when the answer passes the guard.",
          "The five cards go on and turn back at the cache with the list. None of them reaches the database.",
          "When all pages are white, compare two totals: 6 requests came to the application, and 1 query to the database.",
        ],
        when: [{ at: "guard-lowered" }, { at: "guard-raised" }, { at: "guard-raised+1.2", ring: "app" }, { at: "guard-raised+2.5", ring: "pages" }],
      },
      proof: [
        {
          claim: {
            pl: "Odpowiedzi zapisuje w cache i podaje z niego aplikacja. Anicetus daje tylko czas na zapełnienie cache.",
            en: "The application stores the answers in its cache and serves them from there. Anicetus only gives the cache time to fill.",
          },
          quote: "It's the responsibility of the backend application to cache the responses and serve them from the cache. This solution will just give enough time for the cache to be populated.",
          source: 0,
          part: ["takeaway", 0, 1],
        },
        {
          claim: {
            pl: "Gdy odpowiedzi nie da się zapisać w cache, zatrzymanie i puszczenie żądań tylko przesuwa stado w czasie.",
            en: "When the answer cannot be cached, blocking and then releasing only moves the herd in time.",
          },
          quote: "Blocking then releasing only time-shifts the herd; it doesn't remove it.",
          source: 0,
          part: "takeaway",
        },
        {
          claim: {
            pl: "Przechodzi jedno żądanie, a inne są zatrzymane. Gdy odpowiedź jest gotowa, strażnik je puszcza.",
            en: "One request passes, and the others are blocked. When the answer is there, they are released.",
          },
          quote: "only allowing a single request to pass through to the resource, while the others are blocked. Once the resource is available, the blocked requests are released.",
          source: 0,
          part: 0,
        },
        {
          claim: {
            pl: "Anicetus robi request coalescing także dla wielu kopii programu. Biblioteka singleflight działa tylko w jednym procesie.",
            en: "Anicetus also does request coalescing across many copies of a program. The library singleflight works only inside one process.",
          },
          quote: "You run multiple instances and need cross-instance coalescing that in-process singleflight can't give you",
          source: 0,
          part: 1,
        },
        {
          claim: {
            pl: "Autor zaczyna od pytania, czy w ogóle go potrzebujesz: wiele systemów rozwiązuje to już w innym miejscu.",
            en: "The author first asks if you need it at all: many systems already solve this in another place.",
          },
          quote: "The thundering herd is a real problem, but a lot of stacks already solve it somewhere else.",
          source: 0,
          part: 1,
        },
        {
          claim: {
            pl: "Dla kogo jest: jedno żądanie na wiele procesów, przed aplikacją, której nie da się łatwo zmienić, i bez CDN, który zrobiłby to za ciebie.",
            en: "Who it is for: one request for many processes, in front of an application that you cannot easily change, with no CDN that does it for you.",
          },
          quote: "coordinating a single request through to the backend across processes, in front of a backend you can't easily change, without a CDN doing it for you.",
          source: 0,
          part: [0, 1],
        },
        {
          claim: {
            pl: "Domyślny próg gotowego programu (anicetus-http) to 1000 żądań.",
            en: "The default threshold of the anicetus-http server is 1000 requests.",
          },
          quote: "config.Detector.RequestsPerMinute = 1000",
          source: 1,
          part: 1,
        },
        {
          claim: {
            pl: "Bez ustawionego czasu czekania zatrzymane żądanie od razu dostaje 503 z nagłówkiem Retry-After.",
            en: "With no wait time set, a blocked request gets a 503 with Retry-After at once.",
          },
          quote: "Zero disables waiting: blocked requests get an immediate 503 + Retry-After.",
          source: 1,
          part: 1,
        },
      ],
      note: "guard",
      alt: {
        pl: "Jedno zapytanie jest w bazie, a pięć żądań stoi przed szlabanem. Drugie miejsce było wolne, więc zamówienie weszło od razu.",
        en: "One query is in the database, and five requests stand at the barrier. The second place was free, so the order went straight in.",
      },
      scene: {
        entities: [pages, guard, app, database],
        links,
        barrier: { changes: [0.8], orders: [4], group: "one", length: 10.8, still: 5.7, totals: ["reached", "asked", "delayed"], legend: ["wants", "guards", "order"] },
      },
    },
    {
      short: { pl: "Grupa", en: "Group" },
      chapter: "solution",
      title: { pl: "Grupa żądań musi zgadzać się z kluczem cache", en: "The group of requests must match the key of the cache" },
      body: {
        pl: [
          "Trzy strony są w wersji polskiej, trzy w angielskiej. Adres jest ten sam, język (pl albo en) podaje nagłówek, a w cache leżą dwie osobne listy. Strażnik tego nie widzi i dla wszystkich ma jeden szlaban. Wraca polska lista, szlaban idzie w górę, a trzy angielskie żądania dopiero teraz pytają bazę.",
          "Potem każda wersja ma własny szlaban i wystarczają dwa zapytania. Cechy, po których strażnik poznaje takie same żądania, to fingerprint. Muszą zgadzać się z kluczem cache. Złej listy nikt nie dostaje, bo strażnik żadnej nie podaje.",
        ],
        en: [
          "Three pages are in the Polish version, three in the English one. The address is the same, a header names the language (pl or en), and the cache holds two separate lists. The guard does not see this and has one barrier for all. The Polish list comes back, the barrier goes up, and only now do the three English requests ask the database.",
          "Then each version has its own barrier, and two queries are enough. The features that tell the guard which requests are the same are the fingerprint. They must match the key of the cache. Nobody gets a wrong list, because the guard gives none.",
        ],
      },
      takeaway: {
        pl: "Za szeroka grupa każe czekać na cudzą odpowiedź. Za wąska nikogo nie zatrzymuje. Dobra jest taka jak klucz cache.",
        en: "Too wide a group waits for someone else's answer. Too narrow a group stops nobody. The right one is the same as the cache key.",
      },
      watch: {
        pl: [
          "Proste kartki to PL, zaokrąglone to EN. Każda pasuje tylko do swojej wnęki w aplikacji.",
          "Najpierw jest jedna tabliczka „PL + EN”: szlaban idzie w górę, choć wnęka EN jest jeszcze pusta.",
          "Trzy kartki EN stały na darmo i razem idą do bazy.",
          "Potem są dwie tabliczki i dwa szlabany. Każdy idzie w górę dopiero wtedy, gdy wraca jego lista.",
        ],
        en: [
          "Straight cards are PL, round ones are EN. Each fits only its own niche in the application.",
          "First there is one plate, “PL + EN”: the barrier goes up, although the EN niche is still empty.",
          "The three EN cards stood there for nothing, and they go to the database together.",
          "Then there are two plates and two barriers. Each one goes up only when its own list comes back.",
        ],
        when: [{ at: "pages-called" }, { at: "guard-raised" }, { at: "db-crowd" }, { at: "guard-raised.2" }],
      },
      proof: [
        {
          claim: {
            pl: "Gdy fingerprint nie zgadza się z kluczem cache, strażnik łączy żądania, które do siebie nie pasują, albo przepuszcza stado. Powodem bywają ciasteczka i nagłówki z Vary, na przykład język.",
            en: "When the fingerprint does not match the cache key, the guard joins requests that do not belong together, or lets the herd through. The cause can be cookies or the headers in Vary, for example the language.",
          },
          quote: "The fingerprint can't be aligned with the backend's cache key (auth, cookies, Vary headers, query normalization). A mismatch either over-coalesces unrelated requests or lets the herd leak anyway.",
          source: 0,
          part: ["takeaway", 0, 1],
        },
        {
          claim: {
            pl: "To samo mówi standard HTTP o łączeniu żądań w cache: gdy odpowiedź nie pasuje do części z nich, idą one dalej. Mogą na tym stracić czas.",
            en: "The HTTP standard says the same about a cache that joins requests. When the answer does not fit some of them, they have to go on. This can cost time.",
          },
          quote: "if the cache cannot use the returned response for some or all of the collapsed requests, it will need to forward the requests in order to satisfy them, potentially introducing additional latency.",
          source: 3,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Aplikacja musi mieć w cache odpowiedź dla wszystkich żądań z tym samym fingerprintem.",
            en: "The application must have an answer in its cache for all requests with the same fingerprint.",
          },
          quote: "The backend MUST create a cache response for requests with the same fingerprint to avoid the thundering herd to hit the infrastructure.",
          source: 0,
          part: 1,
        },
      ],
      note: "group",
      alt: {
        pl: "Szlaban jest w górze, a w cache leży tylko polska lista. Trzy angielskie żądania czekały na darmo i teraz pytają bazę.",
        en: "The barrier is up, and the cache has only the Polish list. The three English requests waited for nothing and now ask the database.",
      },
      scene: {
        entities: [speaking, sorting, bilingual, database],
        links: asking,
        barrier: {
          halves: [
            { asks: [0.4], group: "one" },
            { asks: [8.8], group: "language" },
          ],
          key: "language",
          longer: 0.8,
          half: 8.5,
          length: 17.2,
          still: 8,
          totals: ["asked", "vain"],
          legend: ["tongue", "plate", "guards"],
        },
      },
    },
    {
      short: { pl: "Po fali", en: "After it" },
      chapter: "failure",
      title: { pl: "Po fali szlaban zostaje w górze", en: "After the wave the barrier stays up" },
      body: {
        pl: [
          "Strażnik nie sprawdza, czy lista leży w cache. Wie tylko, że odpowiedź wróciła. Potem przez ustalony czas nikogo nie zatrzymuje, żeby nie uznać tej samej fali za nowe stado. Ten odpoczynek to cooldown: tutaj 12 s, w programie Anicetus domyślnie 10 minut.",
          "Cena: druga zmiana w tym czasie nie ma ochrony. Lista znika, strony dostają wiadomość, a szlaban nadal jest w górze. Sześć takich samych zapytań idzie do bazy i zamówienie znowu czeka. Cooldown powinien liczyć się od końca fali i być wyraźnie krótszy niż czas między zmianami.",
        ],
        en: [
          "The guard does not check if the list is in the cache. It knows only that the answer came back. After that it stops nobody for a set time, so that it does not take the same wave for a new herd. This rest is the cooldown: here 12 s, in the program Anicetus 10 minutes by default.",
          "The price: a second change in that time has no protection. The list goes, the pages get the message, and the barrier is still up. The same query goes to the database six times, and the order waits again. The cooldown should count from the end of the wave and be clearly shorter than the time between two changes.",
        ],
      },
      takeaway: {
        pl: "Po każdej fali strażnik przez pewien czas odpoczywa. Fala po drugiej zmianie trafia wtedy wprost do bazy.",
        en: "After each wave the guard rests for a time. The wave of a second change then goes straight to the database.",
      },
      watch: {
        pl: [
          "Pierwsza fala kończy się dobrze: szlaban idzie w górę i pięć kartek dostaje listę z cache.",
          "Gdy szlaban jest w górze, a podłoga przed nim jest ciemna, strażnik odpoczywa. Pasek pokazuje, jak długo jeszcze.",
          "Potem znowu lista, koperta i sześć kartek. Szlaban ani drgnie.",
          "Przy bazie jest ten sam obraz co w kroku 1.",
        ],
        en: [
          "The first wave ends well: the barrier goes up, and five cards get the list from the cache.",
          "When the barrier is up and the floor in front of it is dark, the guard rests. The bar shows for how long.",
          "Then again the list, the envelope and six cards. The barrier does not move at all.",
          "At the database you see the same picture as in step 1.",
        ],
        when: [{ at: "guard-raised" }, { at: "guard-raised+1.9" }, { at: "guard-unstopped" }, { at: "db-crowd" }],
      },
      proof: [
        {
          claim: {
            pl: "Po obsłużeniu stada strażnik przez pewien czas nie analizuje żądań. To cooldown.",
            en: "After it has handled a herd, the guard does not look at the requests for a while. This is the cooldown.",
          },
          quote: "After the thundering herd is handled, the detector will stop analysing the requests for a while (cooldown period).",
          source: 0,
          part: ["takeaway", 0],
        },
        {
          claim: {
            pl: "Powód: to samo stado nie ma być wykryte drugi raz.",
            en: "The reason: the same herd should not be detected twice.",
          },
          quote: "This is to avoid the thundering herd to be detected again in a short period of time.",
          source: 0,
          part: 0,
        },
        {
          claim: {
            pl: "Długość odpoczynku dobiera się do ryzyka, że cache będzie nieaktualny.",
            en: "The length of the rest is chosen by the risk of an out-of-date cache.",
          },
          quote: "configured taking the stale cache risk of the backend into account.",
          source: 0,
          part: 1,
        },
        {
          claim: { pl: "Gotowy program odpoczywa domyślnie 10 minut.", en: "The anicetus-http server rests for 10 minutes by default." },
          quote: "config.Detector.CoolDown = 10 * time.Minute",
          source: 1,
          part: 0,
        },
        {
          claim: {
            pl: "Gotowy program zgłasza koniec, gdy tylko przyjdzie odpowiedź. Jej treści ani kodu nie sprawdza.",
            en: "The anicetus-http server reports the end as soon as an answer arrives. It does not check its content or its status.",
          },
          quote: "forwardRequestWithResponseHandler(func(*http.Response) error { return resources.Anicetus.RequestDone(r.Context(), fingerprint) }),",
          source: 2,
          part: 0,
        },
      ],
      note: "rest",
      alt: {
        pl: "Szlaban jest w górze, bo strażnik jeszcze odpoczywa. Cała druga fala poszła do bazy, a zamówienie czeka.",
        en: "The barrier is up, because the guard still rests. The whole second wave went to the database, and an order waits.",
      },
      scene: {
        entities: [pages, resting, app, database],
        links,
        barrier: { changes: [-5.4, 4.8], orders: [8], group: "one", length: 18, still: 10.7, totals: ["reached", "asked", "delayed"], legend: ["guards", "rest", "wants", "order", "tardy"] },
      },
    },
  ],
  checked: "2026-12-28",
  sources: [
    { title: "Anicetus v3.0.0: README and package documentation", url: "https://pkg.go.dev/github.com/rafaeljusto/anicetus/v3@v3.0.0" },
    { title: "Anicetus v3.0.0: settings of the anicetus-http server", url: "https://raw.githubusercontent.com/rafaeljusto/anicetus/v3.0.0/internal/http/config.go" },
    { title: "Anicetus v3.0.0: request handler of the anicetus-http server", url: "https://raw.githubusercontent.com/rafaeljusto/anicetus/v3.0.0/internal/http/handlers.go" },
    { title: "RFC 9111: HTTP Caching", url: "https://www.rfc-editor.org/rfc/rfc9111.txt" },
    { title: "Discord: How Discord Stores Trillions of Messages", url: "https://discord.com/blog/how-discord-stores-trillions-of-messages" },
    { title: "Turbo for Rails: Turbo::Broadcastable", url: "https://www.rubydoc.info/github/hotwired/turbo-rails/Turbo/Broadcastable" },
  ],
};

const TALK = "https://www.youtube.com/watch?v=vInKlTQMKBc";
const REPOSITORY = "https://github.com/rafaeljusto/anicetus";
const CODE = "Rafael Dantas Justo, GitHub";

export const notes = {
  message: {
    items: [
      {
        kind: "model",
        head: { pl: "Liczby tej sceny", en: "The numbers of this scene" },
        text: {
          pl: "Liczby są małe, żeby dało się śledzić każde żądanie. W poprzedniej lekcji to samo zapytanie trwało 3 s. Tutaj trwa **2 s**, żeby scena z sześcioma stronami trwała krócej.",
          en: "The numbers are small, so that you can follow each request. In the lesson before, the same query took 3 s. Here it takes **2 s**, so that the scene with six pages is shorter.",
        },
        rows: [
          { label: { pl: "Otwarte strony", en: "Open pages" }, value: "6" },
          { label: { pl: "Miejsca w bazie", en: "Places in the database" }, value: "2" },
          { label: { pl: "Zapytanie o listę", en: "Query for the list" }, value: "2 s" },
          { label: { pl: "Zamówienie", en: "Order" }, value: { pl: "0,6 s", en: "0.6 s" } },
        ],
      },
      {
        kind: "model",
        head: { pl: "Kiedy zapytań jest tyle, ile stron", en: "When there are as many queries as pages" },
        text: {
          pl: "Gdy wszystkie strony pytają, **zanim pierwsza lista trafi do cache**. Liczy się całe zapytanie razem z drogą. Gdy trwa to 0,1 s, a strony pytają w ciągu 3 s, wystarcza zwykle **jedno albo dwa** zapytania.",
          en: "When all pages ask **before the first list is in the cache**. The whole query counts, with the way there and back. When this takes 0.1 s and the pages ask within 3 s, **one or two** queries are usually enough.",
        },
      },
      {
        kind: "real",
        head: { pl: "Czego spróbować najpierw", en: "What to try first" },
        text: {
          pl: "Gdy aplikacja jest twoja, **zapełnij cache przed wysłaniem wiadomości**. Gdy dwie zmiany następują tuż po sobie, starsza lista **nie może nadpisać nowszej**: pomaga na przykład numer wersji. Z tego samego powodu AWS radzi usuwać listę z cache, a nie ją podmieniać. Gdy lista jest taka sama dla wszystkich, możesz też wysłać ją **w samej wiadomości**. Wysyłanie **po kolei** pomaga, gdy trwa wyraźnie dłużej niż zapytanie. Ceną jest stara lista, którą część stron pokazuje dłużej.",
          en: "When the application is yours, **fill the cache before you send the message**. When two changes come close together, an older list **must not overwrite a newer one**: a version number helps, for example. For the same reason AWS advises you to delete the list from the cache and not to replace it. When the list is the same for everyone, you can also send it **in the message itself**. Sending **one after another** helps when it takes clearly longer than the query. The price is the old list, which some pages show for longer.",
        },
      },
    ],
    links: [
      { title: "Amazon ElastiCache for e-commerce applications", source: "AWS", url: "https://docs.aws.amazon.com/AmazonElastiCache/latest/dg/ecommerce-caching-valkey.html" },
      { title: "Broadcasts: compute once, deliver to all", source: "GraphQL Ruby", url: "https://graphql-ruby.org/guides/subscriptions/broadcast_md.html" },
      { title: "Throttling: messages spread in time", source: "OneSignal", url: "https://documentation.onesignal.com/docs/en/throttling" },
    ],
  },
  guard: {
    items: [
      {
        kind: "model",
        head: { pl: "Od którego żądania i co z resztą", en: "From which request, and what about the rest" },
        text: {
          pl: "Tutaj szlaban opada za **pierwszym** żądaniem, a reszta **czeka** i rusza w jednym rzędzie.",
          en: "Here the barrier comes down behind the **first** request, and the rest **wait** and go on in one row.",
        },
        real: {
          pl: "Gotowy program Anicetus v3.0.0 (anicetus-http) ma **próg, domyślnie 1000**, a zatrzymanym zwraca **503** z nagłówkiem Retry-After: 1. Czekanie trzeba włączyć. Zatrzymywanie od pierwszego żądania (single-flight) opisuje jego **biblioteka**. Czekające ruszają prawie razem, w przypadkowej kolejności.",
          en: "The anicetus-http server v3.0.0 has a **threshold, 1000 by default**, and returns a **503** with Retry-After: 1 to the stopped ones. You have to switch the waiting on. Its **library** describes stopping from the first request on (single-flight). The waiting ones go almost together, in no fixed order.",
        },
      },
      {
        kind: "sign",
        head: { pl: "Ozdoba i nazwa", en: "The decoration and the name" },
        text: {
          pl: "Fale przed szlabanem to tylko ozdoba. Nazwa programu pochodzi z mitologii: Anicetus to jeden ze strażników bram Olimpu.",
          en: "The waves in front of the barrier are only decoration. The name of the program comes from the myths: Anicetus is one of the guardians of the gates of Olympus.",
        },
      },
      {
        kind: "real",
        head: { pl: "Kiedy strażnik jest zbędny", en: "When you need no guard" },
        text: {
          pl: "Gdy możesz zmienić aplikację. Gdy żądania łączy już **CDN albo Varnish**. Gdy robi to **single-flight** w każdej kopii aplikacji: 4 kopie to najwyżej 4 zapytania, a to często wystarcza. Gdy przez chwilę wystarczy **stara lista**. Gdy ruch jest za mały na stado.",
          en: "When you can change the application. When a **CDN or Varnish** already joins the requests. When **single-flight** does it in each copy of the application: 4 copies are 4 queries at most, and that is often enough. When the **old list** is good enough for a moment. When the traffic is too low for a herd.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Najpierw zapis, potem odpowiedź", en: "First store, then answer" },
        text: {
          pl: "Gdy aplikacja odpowiada, **zanim** zapisze listę, szlaban idzie w górę za wcześnie i stado przechodzi. Bez cache wysyła tu i tak **6 zapytań**, a ostatnia strona czeka **13,9 s** zamiast 9,4 s bez strażnika. Trzy kopie aplikacji z osobnymi cache mogą wysłać 5.",
          en: "When the application answers **before** it stores the list, the barrier goes up too early and the herd passes. With no cache it still sends **6 queries** here, and the last page waits **13.9 s** and not 9.4 s as with no guard. Three copies of the application, each with its own cache, can send 5.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Co kierować przez strażnika", en: "What to send through the guard" },
        text: {
          pl: "Strażnik to dodatkowy przystanek, a gdy padnie, nic przez niego nie przejdzie. Kieruj więc do niego **tylko żądania o listę**: na scenie zamówienia i wiadomości idą obok. Zamówienie (POST) program Anicetus przepuściłby bez zatrzymania, a połączeń WebSocket wersja 3.0.0 nie przekazuje. Po podniesieniu szlabanu cała fala trafia do aplikacji **naraz**, więc ona i jej cache muszą ją unieść.",
          en: "The guard is one more stop, and when it is down, nothing gets through it. So send **only the requests for the list** to it: in the scene the orders and the messages go past it. The program Anicetus would let an order (POST) pass with no stop, and version 3.0.0 does not pass WebSocket connections on. When the barrier goes up, the whole wave comes to the application **at once**. The application and its cache must be able to carry it.",
        },
      },
    ],
    links: [
      { title: "Anicetus: the repository", source: CODE, url: REPOSITORY },
      { title: "Anicetus v3.0.0: request.go", source: CODE, url: `${REPOSITORY}/blob/v3.0.0/internal/http/request.go` },
      { title: "Anicetus: a talk by its author (7 min)", source: "Rafael Dantas Justo, YouTube, 2024", url: TALK },
    ],
  },
  group: {
    items: [
      {
        kind: "sign",
        head: { pl: "Kształt kartki", en: "The shape of a card" },
        text: {
          pl: "**Prosta** kartka i prosta wnęka to polska lista. **Zaokrąglona u góry** to angielska. Jej zapytanie trwa tu 0,8 s dłużej, żeby było widać, że to dwa osobne szlabany.",
          en: "A **straight** card and a straight niche are the Polish list. **Round at the top** is the English one. Its query takes 0.8 s longer here, so that you can see two separate barriers.",
        },
      },
      {
        kind: "real",
        head: { pl: "Co Anicetus bierze za takie same", en: "What Anicetus takes as the same" },
        text: {
          pl: "Domyślnie żądania GET o tym samym protokole, hoście, ścieżce i parametrach adresu. **Nagłówek z językiem trzeba dodać samemu**, a jego wartość musi być zawsze zapisana tak samo: „en-US” i „en-US,en;q=0.9” to dwie grupy.",
          en: "By default, GET requests with the same protocol, host, path and query string. **You have to add the language header yourself**. Its value must always be written in the same way: “en-US” and “en-US,en;q=0.9” are two groups.",
        },
      },
      {
        kind: "real",
        head: { pl: "Za wąska grupa", en: "A group that is too narrow" },
        text: {
          pl: "Gdy do cech grupy trafi **ciasteczko sesji**, każda strona jest sama w swojej grupie. Strażnik przepuszcza wtedy wszystkie sześć.",
          en: "When the **session cookie** is part of the group, each page is alone in its group. The guard then lets all six pass.",
        },
      },
      {
        kind: "real",
        head: { pl: "CloudFront sam pilnuje tej zgodności", en: "CloudFront keeps the two equal by itself" },
        text: {
          pl: "Tam cache i łączenie żądań to **jedna część**: CloudFront łączy tylko żądania z tym samym kluczem cache. Strażnik nie zna klucza cache aplikacji, więc zgodności musisz pilnować **ty**.",
          en: "There the cache and the joining of requests are **one part**: CloudFront joins only requests with the same cache key. The guard does not know the cache key of the application, so **you** have to keep the two equal.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Odpowiedź tylko dla jednej osoby", en: "An answer for one person only" },
        text: {
          pl: "Koszyk każdy ma inny, więc takich żądań **nie da się zgrupować**. Tu pomaga rozłożenie żądań w czasie: ostatni krok poprzedniej lekcji.",
          en: "Each person has a different cart, so such requests **cannot form a group**. What helps is to spread them in time: the last step of the lesson before.",
        },
      },
    ],
    links: [
      { title: "Request collapsing and the cache key", source: "Amazon CloudFront", url: "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/RequestAndResponseBehaviorCustomOrigin.html" },
      { title: "Constructing responses from caches, section 4", source: "RFC 9111", url: "https://www.rfc-editor.org/rfc/rfc9111.txt" },
    ],
  },
  rest: {
    items: [
      {
        kind: "model",
        head: { pl: "Długość odpoczynku", en: "The length of the rest" },
        text: {
          pl: "Tutaj **12 s**, żeby zmieścił się w scenie. Przy **4,5 s** szlaban zdążyłby opaść przed drugą falą i każda zmiana dałaby jedno zapytanie.",
          en: "Here **12 s**, so that it fits into the scene. With **4.5 s** the barrier could come down before the second wave, and each change would give one query.",
        },
        real: {
          pl: "W programie Anicetus domyślnie **10 minut**. Krótszy da się ustawić, ale szlaban i tak zostaje w górze **co najmniej 30 s**. Nie ustawiaj **0**: w v3.0.0 ze stanem w pamięci odpoczynek nigdy się wtedy nie kończy. Ta notatka opisuje wersję 3.0.0 z lipca 2026 r. Nowsza może działać inaczej.",
          en: "In the program Anicetus **10 minutes** by default. You can set less, but the barrier still stays up for **at least 30 s**. Do not set **0**: in v3.0.0 with the state in memory the rest then never ends. This note describes version 3.0.0 of July 2026. A newer one can work differently.",
        },
      },
      {
        kind: "real",
        head: { pl: "Jaki czas wybrać", en: "Which time to choose" },
        text: {
          pl: "Wyraźnie krótszy niż czas między zmianami i niż **życie wpisu w cache**. W Anicetus v3.0.0 ze stanem w pamięci ustaw **mniej niż połowę** tego czasu. Na spokojnej stronie odpoczynek trwa tam nawet dwa razy dłużej, niż ustawisz.",
          en: "Clearly shorter than the time between two changes and than **the life of the cache entry**. In Anicetus v3.0.0 with the state in memory, set **less than half** of that time. On a quiet page the rest can last twice as long there as you set.",
        },
      },
      {
        kind: "real",
        head: { pl: "Zwykły ruch też zaczyna odpoczynek", en: "Ordinary traffic starts the rest too" },
        text: {
          pl: "Strażnik, który działa od pierwszego żądania, odpoczywa **także po jednym zwykłym wejściu**. Próg tylko to odsuwa: w gotowym programie v3.0.0 wraca do niego **jedno żądanie na minutę**, więc częstszy ruch w końcu go wyczerpie. Lepszy jest odpoczynek **tylko po fali, w której ktoś czekał** (w bibliotece Anicetus: własny kod). W **v3.0.0** ze stanem w pamięci każde następne żądanie zaczyna odpoczynek od nowa, więc przy ciągłym ruchu sam krótszy cooldown nie pomaga. Tutaj między falami jest cisza.",
          en: "A guard that acts from the first request rests **after one ordinary visit too**. A threshold only puts this off: in the anicetus-http server v3.0.0 it gets back **one request a minute**, so more frequent traffic uses it up in the end. Better is a rest **only after a wave in which somebody waited** (in the Anicetus library: your own code). In **v3.0.0** with the state in memory, each further request starts the rest again. So with steady traffic a shorter cooldown alone does not help. Here no request comes between the waves.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Błąd to też odpowiedź", en: "An error is an answer too" },
        text: {
          pl: "Szlaban powinien iść w górę **tylko po dobrej odpowiedzi**. Gotowy program v3.0.0 nie patrzy na jej kod: po błędzie **500** podnosi szlaban przy pustym cache. Pokazuje to laboratorium.",
          en: "The barrier should go up **only after a good answer**. The anicetus-http server v3.0.0 does not look at the status: after a **500** it raises the barrier with an empty cache. The lab shows it.",
        },
      },
    ],
    links: [
      { title: "Anicetus v3.0.0: README and package documentation", source: "pkg.go.dev", url: "https://pkg.go.dev/github.com/rafaeljusto/anicetus/v3@v3.0.0" },
      { title: "Anicetus v3.0.0: map.go", source: CODE, url: `${REPOSITORY}/blob/v3.0.0/internal/mapexp/map.go` },
      { title: "Anicetus v3.0.0: options.go", source: CODE, url: `${REPOSITORY}/blob/v3.0.0/storage/options.go` },
    ],
  },
  lab: {
    items: [
      {
        kind: "model",
        head: { pl: "Mała fala i cisza między falami", en: "A small wave, and silence between the waves" },
        text: {
          pl: "Fala ma tu 6 stron, dlatego próg 1000 nic nie daje. Przy **5000 otwartych stron** strażnik zatrzymałby większość, ale około **pierwszego tysiąca** i tak by przeszło.",
          en: "The wave has 6 pages here, so a threshold of 1000 does nothing. With **5000 open pages** the guard would stop most of them, but about **the first thousand** would still pass.",
        },
        real: {
          pl: "Strażnik, który działa **od pierwszego żądania**, odpoczywa też po zwykłym wejściu, a tutaj nikt nie wchodzi między falami. W ruchliwym sklepie powinien odpoczywać **tylko po fali, w której ktoś czekał** (notatka kroku 4).",
          en: "A guard that acts **from the first request** rests after an ordinary visit too, and here nobody comes between the waves. In a busy shop it should rest **only after a wave in which somebody waited** (note of step 4).",
        },
      },
      {
        kind: "model",
        head: { pl: "Dwóch strażników, inny podział", en: "Two guards, another split" },
        text: {
          pl: "Zapytań jest najwyżej tyle, ile **strażników razy (próg + 1)**: tutaj 2 × 3, a przy losowym podziale **od 3 do 6**. Od pierwszego żądania byłyby **2**, i to często wystarcza. Jedno dostaniesz, gdy takie same żądania trafiają zawsze **do tego samego strażnika** albo gdy strażnicy mają **wspólny stan**. W Anicetus v3.0.0 daje go biblioteka ze stanem w Redisie.",
          en: "There are at most as many queries as **guards times (threshold + 1)**: here 2 × 3, and with a random split **3 to 6**. From the first request there would be **2**, and that is often enough. You get one when the same requests always go **to the same guard**, or when the guards have **a shared state**. In Anicetus v3.0.0 the library gives it, with its state in Redis.",
        },
      },
      {
        kind: "real",
        head: { pl: "Odesłana strona musi wrócić sama", en: "A page that is sent away must come back by itself" },
        text: {
          pl: "Nagłówek Retry-After mówi tylko, **kiedy** wrócić. Kod strony musi to zrobić **sam**, najlepiej po **losowym** czasie, żeby strony nie wróciły całą falą. Zatrzymana strona nie wraca, ale przez cały ten czas trzyma **otwarte połączenie**.",
          en: "The Retry-After header says only **when** to come back. The code of the page has to do it **itself**, best after a **random** time, so that the pages do not come back as one wave. A page that is held does not come back, but it keeps **a connection open** all that time.",
        },
      },
      {
        kind: "real",
        head: { pl: "Po błędzie i po timeoucie", en: "After an error and after a timeout" },
        text: {
          pl: "Po błędzie szlaban powinien **pozostać opuszczony**, a przejść powinno następne żądanie: w bibliotece Anicetus robi to **Cleanup**. **Timeout** musi być dłuższy niż najwolniejsze zwykłe zapytanie, inaczej pierwsze strony nie dostaną listy. **Limit czekania** musi być dłuższy niż timeout i jeszcze jedno zapytanie: tutaj 10 s, a nie 6 s. Timeout strażnika nie przerywa zapytania w bazie, więc baza potrzebuje własnego.",
          en: "After an error the barrier should **stay down**, and the next request should pass: in the Anicetus library **Cleanup** does this. The **timeout** must be longer than the slowest normal query, or the first pages do not get the list. The **limit of the wait** must be longer than the timeout and one more query: here 10 s, not 6 s. The timeout of the guard does not stop the query in the database, so the database needs its own.",
        },
        real: {
          pl: "W gotowym programie v3.0.0 strażnik czeka domyślnie **30 s**. Krótszy czas ustawia **ANICETUS_BACKEND_TIMEOUT**: pytająca strona dostaje wtedy błąd 500, a przechodzi następne żądanie. Gdy pytająca strona się zamknie, następne przechodzi od razu.",
          en: "In the anicetus-http server v3.0.0 the guard waits for **30 s** by default. **ANICETUS_BACKEND_TIMEOUT** sets a shorter time: the page that asks then gets a 500, and the next request passes. When the page that asks is closed, the next one passes at once.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Tego tu nie widać", en: "What you do not see here" },
        text: {
          pl: "Lista może zmienić się jeszcze raz, **zanim skończy się pierwsze zapytanie**. W cache zostaje wtedy stara lista i dostają ją wszyscy, którzy czekali. Aplikacja nie powinna zapisywać wyniku, gdy listę usunięto w trakcie zapytania. Musi wtedy **zapytać jeszcze raz, zanim odpowie**: inaczej szlaban pójdzie w górę przy pustym cache.",
          en: "The list can change once more **before the first query ends**. Then the old list stays in the cache, and all who waited get it. The application should not store a result when the list was removed during the query. It must then **ask again before it answers**: if not, the barrier goes up with an empty cache.",
        },
      },
    ],
    links: [
      { title: "Anicetus v3.0.0: handlers.go", source: CODE, url: `${REPOSITORY}/blob/v3.0.0/internal/http/handlers.go` },
      { title: "503 Service Unavailable, section 15.6.4", source: "RFC 9110", url: "https://www.rfc-editor.org/rfc/rfc9110.txt" },
    ],
  },
};

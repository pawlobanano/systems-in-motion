const PAPER = "https://www.vldb.org/pvldb/vol8/p886-vattani.pdf";
const SRE = "https://sre.google/sre-book/addressing-cascading-failures/";
const FACEBOOK = { title: "Scaling Memcache at Facebook", source: "USENIX NSDI, 2013 (PDF)", url: "https://www.usenix.org/system/files/conference/nsdi13/nsdi13-final170_update.pdf" };

export default {
  expiry: {
    items: [
      {
        kind: "model",
        head: { pl: "Liczby tej sceny", en: "The numbers of this scene" },
        text: {
          pl: "Liczby są małe, żeby dało się śledzić każde żądanie. **Trzecie miejsce w bazie** wystarczyłoby, żeby zamówienie tu nie czekało. Zapytań nadal byłoby cztery.",
          en: "The numbers are small, so that you can follow each request. **A third place in the database** would be enough here: the order would not wait. There would still be four queries.",
        },
        rows: [
          { label: { pl: "Miejsca w bazie", en: "Places in the database" }, value: "2" },
          { label: { pl: "Zapytanie o listę", en: "Query for the list" }, value: "3 s" },
          { label: { pl: "Droga do bazy i z powrotem", en: "Way to the database and back" }, value: { pl: "0,8 s", en: "0.8 s" } },
          { label: { pl: "Życie listy w cache", en: "Life of the list in the cache" }, value: "10 s" },
        ],
      },
      {
        kind: "model",
        head: { pl: "Kto pyta bazę", en: "Who asks the database" },
        text: {
          pl: "Na scenie żądanie samo idzie od kupującego do cache, a potem do bazy.",
          en: "In the scene, a request goes by itself from the buyer to the cache and then to the database.",
        },
        real: {
          pl: "Robi to **kod sklepu** albo **serwer cache**, który stoi przed sklepem. Miejsce w bazie to na przykład wolne połączenie.",
          en: "**The code of the shop** does it, or **a cache server** that stands in front of the shop. A place in the database is, for example, a free connection.",
        },
      },
      {
        kind: "real",
        head: { pl: "Najpierw szybsze zapytanie", en: "First, a faster query" },
        text: {
          pl: "Gdyby zapytanie trwało **0,1 s**, przy tym samym ruchu byłoby tu **jedno** zapytanie, a nie stado. Sprawdź też, czy baza wytrzyma cały ruch **z pustym cache**. Jeśli tak, stado jej nie przeciąży.",
          en: "If the query took **0.1 s**, the same traffic would give **one** query here and no herd. Also check if the database can carry all the traffic **with an empty cache**. If it can, a herd does not overload it.",
        },
      },
      {
        kind: "real",
        head: { pl: "Lista znika nie tylko z upływem czasu", en: "Not only time removes the list" },
        text: {
          pl: "Kod sklepu może ją też usunąć **po zapisie nowych danych**. Jeśli stara lista jeszcze nikomu nie szkodzi, lepiej **oznaczyć ją jako starą** niż usuwać (krok 3). Zapytanie, które ruszyło **przed zapisem**, może po usunięciu włożyć do cache starą odpowiedź. Jeśli to szkodzi, nie zapisuj wyniku, gdy wpis usunięto w trakcie zapytania. Nowy serwer cache albo cache po restarcie jest **pusty**, więc brakuje w nim wielu kluczy naraz.",
          en: "The code of the shop can also remove it **after a write of new data**. If the old list still harms nobody, it is better to **mark it as old** than to remove it (step 3). A query that started **before the write** can put the old answer into the cache after the removal. If that does harm, do not store a result when the entry was removed during the query. A new cache server, or a cache after a restart, is **empty**, so many keys are missing at once.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Stado potrafi się samo napędzać", en: "A herd can feed itself" },
        text: {
          pl: "Wiele takich samych zapytań **spowalnia bazę**. Na nową listę czeka się wtedy dłużej, więc dochodzą kolejne żądania. Ta scena tego nie pokazuje: baza ma tu zawsze tę samą prędkość.",
          en: "Many equal queries **slow the database down**. The new list then takes longer, so more requests join. This scene does not show it: here the database always has the same speed.",
        },
      },
    ],
    links: [
      { title: "Optimal Probabilistic Cache Stampede Prevention", source: "VLDB, 2015 (PDF)", url: PAPER },
      { title: "Addressing Cascading Failures", source: "Google SRE Book", url: SRE },
      FACEBOOK,
    ],
  },
  one: {
    items: [
      {
        kind: "model",
        head: { pl: "Jedno zapytanie na co?", en: "One query for what?" },
        text: {
          pl: "Na scenie jest **jeden cache** i przy nim działa reguła, więc zapytanie też jest jedno.",
          en: "The scene has **one cache**, and the rule works there, so there is also one query.",
        },
        real: {
          pl: "Zapytań jest tyle, ile **kopii tej reguły**. Biblioteka w pamięci procesu daje jedno na kopię sklepu, więc 4 kopie wyślą do 4. To **często wystarcza**. Wspólna blokada, na przykład w Redisie, daje jedno na wszystkie, jeśli reszta **czeka i zagląda do cache**, zamiast pytać bazę po kolei. Musi też **sama wygasać**, bo proces, który ją trzyma, może paść. Proces może zwolnić **tylko własną** blokadę. W przykładzie Redisa (link niżej) po upływie limitu pytają bazę **wszyscy, którzy czekali**. Przepuść tylko jednego. Regułę może też trzymać **strażnik przed aplikacją**: to następna lekcja.",
          en: "There are as many queries as **copies of the rule**. A library in the memory of the process gives one for each copy of the shop, so 4 copies send up to 4. That is **often enough**. A shared lock, for example in Redis, gives one for all copies if the others **wait and look in the cache**. They must not ask the database in turn. The lock must also **expire by itself**, because the process that holds it can die. A process may release **only its own** lock. In the Redis example (link below), **all who waited** ask the database when the limit passes. Let only one through. **A guard in front of the application** can keep the rule too: that is the next lesson.",
        },
      },
      {
        kind: "real",
        head: { pl: "Czy masz to już włączone", en: "You may already have it" },
        text: {
          pl: "**Varnish** łączy takie żądania domyślnie, ale żądanie z **ciasteczkiem** domyślnie omija cache. Na stronie wspólnej dla wszystkich usuń ciasteczko z żądania. W **nginx** trzeba włączyć proxy_cache_lock, a chroni on tylko nowy wpis. Ustawienia dla wpisu, który wygasł, są w notatce kroku 3.",
          en: "**Varnish** joins such requests by default, but a request with a **cookie** skips the cache by default. For a page that is the same for everyone, remove the cookie from the request. In **nginx** you have to switch on proxy_cache_lock, and it protects only a new entry. The settings for an entry that expired are in the note of step 3.",
        },
      },
      {
        kind: "real",
        head: { pl: "Jaki limit czekania", en: "How long the wait may be" },
        text: {
          pl: "Dłuższy niż zwykłe zapytanie. nginx z włączoną blokadą ma dwa limity, oba domyślnie po **5 s**. Pierwszy (proxy_cache_lock_age) przepuszcza jedno następne żądanie i zapisuje jego odpowiedź. Drugi (proxy_cache_lock_timeout) przepuszcza **każde, które samo czeka 5 s**, a odpowiedzi nie zapisuje. Ustaw dla niego wyraźnie dłuższy czas. Zawieszone zapytanie nadal zajmuje miejsce, dlatego **ustaw timeout także w bazie**.",
          en: "Longer than a normal query. With the lock on, nginx has two limits, both **5 s** by default. The first (proxy_cache_lock_age) lets one next request through and stores its answer. The second (proxy_cache_lock_timeout) lets **each request through that has waited 5 s itself**, but does not store the answer. Set it clearly longer. A query that hangs still holds its place, so **set a timeout in the database too**.",
        },
      },
      {
        kind: "real",
        head: { pl: "Ile to daje", en: "How much it helps" },
        text: {
          pl: "Facebook podał wynik dla kluczy szczególnie podatnych na stado. W szczycie było to **17 000** zapytań na sekundę bez tej reguły i **1300** z nią.",
          en: "Facebook reported the result for keys that were especially prone to herds. The peak was **17,000** queries a second without this rule and **1,300** with it.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Nie dla prywatnych odpowiedzi", en: "Not for private answers" },
        text: {
          pl: "Strona z danymi jednego kupującego **nie może trafić do innych**. Oznacz ją jako prywatną i nie każ takim żądaniom czekać na siebie. Inaczej mogą iść do bazy **jedno po drugim**.",
          en: "A page with the data of one buyer **must not reach the others**. Mark it as private, and do not let such requests wait for each other. If they wait, they can go to the database **one after another**.",
        },
      },
    ],
    links: [
      { title: "Request coalescing with Go singleflight", source: "Redowan Delowar", url: "https://rednafi.com/go/request-coalescing/" },
      { title: "FusionCache for C#/.NET", source: "Redis", url: "https://redis.io/docs/latest/integrate/fusioncache/" },
      { title: "Cache-aside with a lock (Java, Lettuce)", source: "Redis", url: "https://redis.io/docs/latest/develop/use-cases/cache-aside/java-lettuce/" },
      FACEBOOK,
    ],
  },
  stale: {
    items: [
      {
        kind: "model",
        head: { pl: "Jak długo wolno podawać starą listę", en: "How long the old list may be served" },
        text: { pl: "Tutaj **10 s** po terminie.", en: "Here **10 s** after its time." },
        real: {
          pl: "Varnish też ma domyślnie 10 s. W **nginx** ten czas podaje nagłówek stale-while-revalidate, a do tego trzeba włączyć proxy_cache_background_update. Bez niego pierwszy kupujący czeka. Gdy ten czas minie, nginx przepuszcza **każde żądanie**, także z proxy_cache_lock. Ustawienie proxy_cache_use_stale updating **nie ma limitu wieku**.",
          en: "Varnish also has 10 s by default. In **nginx** the header stale-while-revalidate gives this time, and you also have to switch on proxy_cache_background_update. Without it, the first buyer waits. When this time is over, nginx lets **every request** through, even with proxy_cache_lock. The setting proxy_cache_use_stale updating **has no limit of age**.",
        },
      },
      {
        kind: "real",
        head: { pl: "Gdy lista leży w Redisie", en: "When the list is in Redis" },
        text: {
          pl: "Redis sam **usuwa klucz**, gdy mija jego czas, więc starej listy by nie było. Dlatego kod sklepu zapisuje listę z **dłuższym czasem życia**, a obok niej własny, wcześniejszy termin odświeżenia. Amazon nazywa wcześniejszy termin soft TTL, a dłuższy czas hard TTL.",
          en: "Redis itself **deletes a key** when its time ends, so there would be no old list. The fix: the code of the shop stores the list with **a longer time to live** and its own, earlier time for a refresh. Amazon calls the earlier one the soft TTL and the longer one the hard TTL.",
        },
      },
      {
        kind: "real",
        head: { pl: "Gdy baza zwraca błąd", en: "When the database returns an error" },
        text: {
          pl: "**Nie usuwaj starej listy**: podawaj ją aż do hard TTL. W HTTP pozwala na to dyrektywa stale-if-error. Gdy starej listy nie ma, **zapamiętaj na krótko sam błąd** (negative cache). Inaczej każde następne żądanie znów pyta bazę, która zawodzi.",
          en: "**Do not remove the old list**: serve it until the hard TTL. In HTTP, the directive stale-if-error allows this. When there is no old list, **keep the error itself for a short time** (a negative cache). Otherwise each next request asks the failing database again.",
        },
      },
      {
        kind: "real",
        head: { pl: "A może odświeżyć przed terminem?", en: "What about a refresh before the time ends?" },
        text: {
          pl: "Może to robić **proces w tle**. Trzeba jednak pilnować, żeby działał, a listę liczy on także wtedy, gdy **nikt jej nie ogląda**. Mogą to też robić same żądania: krótko przed terminem każde **losuje**, czy ma odświeżyć listę, i zwykle wypada na **jedno albo kilka**. Gdyby odświeżały wszystkie, stado tylko przyszłoby wcześniej.",
          en: "**A background process** can do it. But you have to make sure that it runs, and it computes the list even when **nobody looks at it**. The requests can do it too: shortly before the time ends, each one **draws by chance** if it should refresh the list. Usually **one or a few** do. If all of them did, the herd would only come earlier.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Ostatnia sztuka i cena", en: "The last piece and the price" },
        text: {
          pl: "AWS proponuje trzymać w cache opis produktu przez 5 minut, a **stan magazynu tylko 30 s**, i usuwać go przy każdym zakupie. Czy jest ostatnia sztuka i jaka jest cena, sklep powinien sprawdzić przy zamówieniu **w bazie, a nie w cache**. Sprawdź i zmniejsz stan **jednym zapisem z warunkiem**. Inaczej dwaj kupujący mogą dostać tę samą sztukę.",
          en: "AWS suggests 5 minutes in the cache for product details and **only 30 s for the stock count**, removed at each purchase. At the order, the shop should check the last piece and the price **in the database, not in the cache**. Check and lower the count in **one write with a condition**. Otherwise two buyers can get the same piece.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Wiele kluczy wygasa razem", en: "Many keys expire together" },
        text: {
          pl: "Klucze zapisane w tej samej chwili **z tym samym czasem życia** wygasają razem. Pomaga **losowy dodatek do tego czasu**. Jednemu popularnemu kluczowi nie pomoże, bo ten i tak wygasa raz dla wszystkich. Po restarcie cache brakuje **wszystkich kluczy naraz**, więc wpuszczaj ruch stopniowo, aż cache się napełni.",
          en: "Keys that are stored at the same moment **with the same time to live** expire together. **A random part in that time** helps. It does nothing for one popular key, which still expires once for everyone. After a restart of the cache, **all keys are missing at once**, so let the traffic in gradually until the cache fills.",
        },
      },
    ],
    links: [
      { title: "EXPIRE: how a key is deleted", source: "Redis", url: "https://redis.io/docs/latest/commands/expire/" },
      { title: "Grace mode and keep", source: "Varnish", url: "https://www.varnish.org/docs/users-guide/vcl-grace/" },
      { title: "Sometimes I cache", source: "Cloudflare", url: "https://blog.cloudflare.com/sometimes-i-cache/" },
    ],
  },
  returns: {
    items: [
      {
        kind: "model",
        head: { pl: "Liczby tej sceny", en: "The numbers of this scene" },
        text: {
          pl: "To losowanie wybraliśmy, bo jest czytelne. W innych losowaniach zamówienie czekało ponad sekundę mniej więcej **raz na 30**.",
          en: "We chose this draw because it is easy to read. In other draws, the order waited over a second about **once in 30**.",
        },
        rows: [
          { label: { pl: "Równe czekanie", en: "Equal wait" }, value: "2 s" },
          { label: { pl: "Losowy dodatek", en: "Random extra" }, value: { pl: "0 do 5 s", en: "0 to 5 s" } },
          { label: { pl: "Pytanie o status", en: "Request for a status" }, value: { pl: "1,5 s", en: "1.5 s" } },
          { label: { pl: "Restart bazy", en: "Restart of the database" }, value: { pl: "1,4 s", en: "1.4 s" } },
        ],
      },
      {
        kind: "model",
        head: { pl: "Kto naprawdę pyta bazę", en: "Who really asks the database" },
        text: { pl: "Na scenie aplikacja pyta bazę wprost i zawsze czeka na odpowiedź.", en: "In the scene, an app asks the database directly and always waits for the answer." },
        real: {
          pl: "Aplikacja łączy się z **serwerem sklepu**, a dopiero on z bazą. Może też się poddać i **zapytać jeszcze raz**. Baza często liczy wtedy dalej stare zapytanie, więc fala wraca większa.",
          en: "An app connects to **the server of the shop**, and that server asks the database. An app can also give up and **ask again**. The database then often still runs the old query, so the wave comes back larger.",
        },
      },
      {
        kind: "real",
        head: { pl: "Czy twoja biblioteka losuje czas czekania", en: "Does your library randomise the wait" },
        text: {
          pl: "Standard WebSocket uznaje losowe **0 do 5 s** za rozsądne pierwsze czekanie. Każde następne ma być dłuższe, **do ustalonej granicy**, i nadal losowe. Klient SignalR w JavaScripcie po włączeniu ponawiania czeka domyślnie **u każdego tak samo**: 0, 2, 10 i 30 s, bez losowania. Po czwartej nieudanej próbie przestaje.",
          en: "The WebSocket standard calls a random **0 to 5 s** a reasonable first wait. Each next one should be longer, **up to a set limit**, and still random. The JavaScript client of SignalR, with reconnecting switched on, waits **the same for everyone** by default: 0, 2, 10 and 30 s, with no random part. After the fourth failed try it stops.",
        },
      },
      {
        kind: "real",
        head: { pl: "Dawne użycie tej nazwy", en: "An early use of the name" },
        text: {
          pl: "W 1992 r. nazywano tak w Uniksie budzenie **wszystkich** czekających procesów, gdy pracę mógł dostać **jeden**. Google używa tej nazwy także dla zadań, które wiele zespołów ustawia na północ.",
          en: "In 1992, Unix engineers used it when **all** waiting processes woke up, although only **one** could get the work. Google also uses the name for jobs that many teams schedule for midnight.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Jitter nie zmniejsza pracy", en: "Jitter does not reduce the work" },
        text: {
          pl: "Przy **100 aplikacjach** praca trwałaby tu 75 s, więc rozrzut 5 s by nie wystarczył. Gdy przeciążenie trwa długo, losowe czekanie tylko odkłada pracę. Trzeba wtedy **ograniczyć wejście** i zwiększać limit małymi krokami.",
          en: "With **100 apps** the work would take 75 s here, so a spread of 5 s would not be enough. In a long overload, random waits only put the work off. Then you have to **limit the entry** and raise the limit in small steps.",
        },
      },
    ],
    links: [
      { title: "What is Backoff For?", source: "Marc Brooker", url: "https://brooker.co.za/blog/2022/08/11/backoff.html" },
      { title: "The WebSocket Protocol, 7.2.3", source: "RFC 6455", url: "https://www.rfc-editor.org/rfc/rfc6455.txt" },
      { title: "SignalR JavaScript client", source: "Microsoft", url: "https://learn.microsoft.com/en-us/aspnet/core/signalr/javascript-client" },
      { title: "Re: SVR4 semaphore overhead???", source: "Usenet, 1992", url: "https://discmaster.textfiles.com/view/30665/NN_1992_18.iso/spool/comp/unix/programm/4308" },
      { title: "Distributed Periodic Scheduling with Cron Service", source: "Google SRE Book", url: "https://sre.google/sre-book/distributed-periodic-scheduling/" },
    ],
  },
  testing: {
    items: [
      {
        kind: "model",
        head: { pl: "Co przenieść do siebie", en: "What to take home" },
        text: {
          pl: "**Regułę, nie liczby**: zapytań jest tyle, ile żądań przyjdzie, zanim nowa lista trafi do cache. Pierwsze żądanie pyta zawsze. Zapytanie 0,1 s dałoby tu **jedno**, a nie cztery. Przy losowym ruchu byłoby ich średnio około dwóch, a nie pięciu. Przy 100 żądaniach na sekundę **stado i tak by było**.",
          en: "**The rule, not the numbers**: there are as many queries as requests that come before the new list is in the cache. The first request always asks. A query of 0.1 s would give **one** here, not four. With random traffic there would be about two on average, not five. With 100 requests a second **there would still be a herd**.",
        },
      },
      {
        kind: "model",
        head: { pl: "Szkoda zależy od bazy", en: "The harm depends on the database" },
        text: {
          pl: "Przy losowym ruchu jakieś zamówienie czekało ponad sekundę **w większości prób** z dwoma miejscami, a z czterema **dużo rzadziej**. Dokładny wynik zależy od liczby zamówień.",
          en: "With random traffic, some order waited over a second in **most runs** with two places, and **much less often** with four. The exact result depends on the number of orders.",
        },
      },
      {
        kind: "model",
        head: { pl: "Wisi tylko pierwsze zapytanie", en: "Only the first query hangs" },
        text: {
          pl: "Gdyby wisiało każde, „jeszcze jeden” zająłby drugie miejsce na stałe. **Timeout w bazie** zwalniałby miejsca dla zamówień, ale nowej listy nadal by nie było.",
          en: "If each query hung, “one more” would hold the second place too. **A timeout in the database** would free places for orders, but there would still be no new list.",
        },
      },
      {
        kind: "model",
        head: { pl: "Więcej aplikacji, większy rozrzut", en: "More apps need a larger spread" },
        text: {
          pl: "Przy rozrzucie 5 s któreś z dwóch zamówień czekało ponad sekundę w około **8%** losowań z 4 aplikacjami i **prawie zawsze** z 20.",
          en: "With a spread of 5 s, one of the two orders waited over a second in about **8%** of the draws with 4 apps. With 20 apps it was **nearly always**.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Tego tu nie widać", en: "What you do not see here" },
        text: {
          pl: "Kupujący nie odświeżają strony, a aplikacje nie pytają drugi raz, gdy odpowiedź się spóźnia. Dlatego żadne ustawienie nie pokazuje przeciążenia, które **nie mija samo**.",
          en: "Buyers do not reload the page, and apps do not ask again when an answer is late. So no setting shows an overload that **does not end by itself**.",
        },
      },
    ],
    links: [
      { title: "Module ngx_http_proxy_module: proxy_cache_lock_age", source: "nginx", url: "https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_cache_lock_age" },
      { title: "Optimal Probabilistic Cache Stampede Prevention", source: "VLDB, 2015 (PDF)", url: PAPER },
      { title: "What is Backoff For?", source: "Marc Brooker", url: "https://brooker.co.za/blog/2022/08/11/backoff.html" },
    ],
  },
};

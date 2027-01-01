const AZURE = "https://learn.microsoft.com/en-us/azure/architecture/patterns/circuit-breaker";
const R4J = "https://resilience4j.readme.io/docs/circuitbreaker";
const POLLY = "https://www.pollydocs.org/strategies/circuit-breaker.html";
const SHOPIFY = "https://shopify.engineering/circuit-breaker-misconfigured";

export default {
  silence: {
    items: [
      {
        kind: "model",
        head: { pl: "Liczby tej sceny", en: "The numbers of this scene" },
        text: {
          pl: "Liczby są małe, żeby dało się śledzić każde żądanie. **Trzecie miejsce** albo **timeout 3 s** wystarczyłyby, żeby żaden status tu nie czekał.",
          en: "The numbers are small, so that you can follow each request. **A third place** or **a timeout of 3 s** would be enough here: no status would wait.",
        },
        rows: [
          { label: { pl: "Miejsca", en: "Places" }, value: "2" },
          { label: "Timeout", value: "5 s" },
          { label: { pl: "Odpowiedź przewoźnika", en: "Answer of the carrier" }, value: "1 s" },
          { label: { pl: "Status liczymy jako „czekał”", en: "A status counts as “waited”" }, value: { pl: "po 1 s przed serwisem", en: "after 1 s in front" } },
        ],
      },
      {
        kind: "model",
        head: { pl: "Dwie ceny na metkach", en: "Two prices on the tags" },
        text: {
          pl: "**14** od przewoźnika i **20** z ustawień sklepu to liczby wymyślone dla tej sceny.",
          en: "**14** from the carrier and **20** from the shop's settings are invented for this scene.",
        },
        real: {
          pl: "Shopify też pokazuje **stawki zapasowe**, gdy wszystkie ceny od przewoźników zawiodą z powodu problemu technicznego i nie ma innej stawki.",
          en: "Shopify also shows **backup rates** when all carrier rates fail for a technical reason and no other rate applies.",
        },
      },
      {
        kind: "real",
        head: { pl: "Ile miejsc jest zajętych", en: "How many places are taken" },
        text: {
          pl: "Średnio tyle, ile wynosi **liczba żądań na sekundę razy czas odpowiedzi**. W przykładzie Google 1000 żądań na sekundę po 100 ms zajmuje 100 z 1000 wątków. Gdy 5% z nich wisi przez 100 s, serwis obsłuży już tylko 19,6% żądań.",
          en: "On average, **requests per second times response time**. In Google's example, 1,000 requests per second of 100 ms each keep 100 of 1,000 threads busy. When 5% of them hang for 100 s, the service can handle only 19.6% of the requests.",
        },
      },
      {
        kind: "real",
        head: { pl: "Najpierw krótszy timeout", en: "First, a shorter timeout" },
        text: {
          pl: "To dobry pierwszy krok, także w przykładzie Google, i **przy małym ruchu może wystarczyć**. Timeout musi jednak być dłuższy niż zwykła odpowiedź. Przy dużym ruchu nawet krótkie czekanie potrafi zająć wszystkie miejsca.",
          en: "It is a good first step, also in Google's example, and **at low traffic it can be enough**. But the timeout must stay longer than a normal answer. With a lot of traffic, even short waits can take all the places.",
        },
      },
    ],
    links: [
      { title: "Addressing Cascading Failures", source: "Google SRE Book", url: "https://sre.google/sre-book/addressing-cascading-failures/" },
      { title: "Napkin Math: Circuit Breakers", source: "Simon Hørup Eskildsen", url: "https://sirupsen.com/napkin/problem-11-circuit-breakers" },
      { title: "How backup shipping rates work", source: "Shopify", url: "https://help.shopify.com/en/manual/fulfillment/setup/shipping-rates/backup-rates" },
    ],
  },
  opens: {
    items: [
      {
        kind: "model",
        head: { pl: "Reguła tej sceny", en: "The rule of this scene" },
        text: {
          pl: "Liczą się **4 ostatnie wyniki**, a breaker decyduje dopiero wtedy, gdy ma wszystkie cztery. Otwiera się przy **50% błędów** i odmawia przez **6 s**.",
          en: "The **last 4 results** count, and the breaker decides only when it has all four. It opens at **50% failures** and refuses for **6 s**.",
        },
        real: {
          pl: "Resilience4j domyślnie otwiera się przy 50% błędów w **100 ostatnich wywołaniach**, a przerwa trwa 60 s. Polly (.NET) domyślnie otwiera się przy 10% błędów w **30 s**, a przerwa trwa 5 s.",
          en: "By default, Resilience4j opens at 50% failures in the **last 100 calls**, and the wait time is 60 s. By default, Polly (.NET) opens at 10% failures in **30 s**, and the wait time is 5 s.",
        },
      },
      {
        kind: "model",
        head: { pl: "Co liczy się jako błąd", en: "What counts as a failure" },
        text: {
          pl: "Tutaj liczy się **timeout** (✕). Stare wywołanie, które kończy się przy otwartym breakerze, **niczego już nie zmienia**. Odmowa (−) się nie liczy, bo wywołania nie było. Odmowa trwa tu 0,6 s, żeby było ją widać.",
          en: "Here a **timeout** (✕) counts. An old call that ends while the breaker is open **changes nothing any more**. A refusal (−) does not count, because there was no call. A refusal takes 0.6 s here, so that you can see it.",
        },
        real: {
          pl: "Liczy się też błąd serwera. Standardowy handler HTTP w .NET liczy **500 i wyższe, 408 i 429**. Poprawne „nie”, na przykład „paczka jest za ciężka”, to zwykła odpowiedź i **nie powinno otwierać** breakera. Resilience4j domyślnie liczy **każdy wyjątek**, więc takie odpowiedzi trzeba wykluczyć w ustawieniach.",
          en: "A server error counts too. The standard HTTP handler of .NET counts **500 and above, 408 and 429**. A correct “no”, for example “this parcel is too heavy”, is a normal answer and **should not open** the breaker. By default, Resilience4j counts **every exception**, so exclude such answers in the settings.",
        },
      },
      {
        kind: "real",
        head: { pl: "Kolejność: retry, breaker, timeout", en: "The order: retry, breaker, timeout" },
        text: {
          pl: "Tak, od zewnątrz do środka, układają je .NET i Resilience4j. Timeout stoi **pod breakerem**, bo inaczej breaker może go nie policzyć. Musi też **naprawdę przerwać wywołanie**, na przykład w kliencie HTTP. **Każde ponowienie to osobne wywołanie** w wynikach i dodatkowy ruch u dostawcy, więc przy otwartym breakerze retry powinien przestać. Żądanie zajmuje miejsce przez **wszystkie próby i przerwy między nimi**, więc ogranicz też łączny czas: standardowy handler HTTP w .NET daje domyślnie 30 s. Ponawiaj tylko to, **co wolno powtórzyć**. Ten sam handler domyślnie ponawia także POST: wyłącz to tam, gdzie powtórka szkodzi.",
          en: ".NET and Resilience4j use this order, from the outside to the inside. The timeout stands **under the breaker**, or else the breaker may not count it. It must also **really stop the call**, for example in the HTTP client. **Each retry is a separate call** in the results and more load for the supplier, so the retry should stop when the breaker is open. A request holds its place through **all the tries and the waits between them**, so limit the total time too: the standard HTTP handler of .NET allows 30 s by default. Retry only **what is safe to repeat**. By default, the same handler retries POST too: switch that off where a repeat does harm.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Przy małym ruchu breaker może się nie otworzyć", en: "At low traffic the breaker may not open" },
        text: {
          pl: "Obie biblioteki potrzebują domyślnie **co najmniej 100 wywołań**, a Polly w ciągu 30 s. Kopia serwisu, która razem z ponowieniami wysyła stale 3 wywołania na sekundę, zbiera ich w tym czasie tylko 90, więc breaker z Polly **się nie otworzy**. Ten z Resilience4j zacznie oceniać wyniki dopiero po około 33 s. Przy małym ruchu zmniejsz to minimum.",
          en: "By default, both libraries need **at least 100 calls**, and Polly needs them within 30 s. A copy of the service that sends a steady 3 calls per second, retries included, collects only 90 in that time, so a Polly breaker **does not open**. The one in Resilience4j starts to judge the results only after about 33 s. At low traffic, lower this minimum.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Zamknięty breaker nie chroni miejsc", en: "A closed breaker does not protect the places" },
        text: {
          pl: "Breaker nie otworzy się, gdy dostawca odpowiada **wolno, ale przed timeoutem**. Nie otworzy go też mała część wiszących wywołań: 5% z przykładu Google to mniej niż próg 50%. Resilience4j ma osobny próg powolnych wywołań, ale domyślnie liczy dopiero te ponad 60 s. Liczbę jednoczesnych wywołań ogranicza inny wzorzec, **bulkhead**: pokazuje go test „Zwłoka” w laboratorium.",
          en: "A supplier that answers **slowly but before the timeout** does not open it. A small share of calls that hang does not open it either. The 5% of Google's example are below a threshold of 50%. Resilience4j has a separate threshold for slow calls, but by default it counts only those over 60 s. Another pattern limits the number of calls at the same time, the **bulkhead**: the test “Slow” in the lab shows it.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Odpowiedź zastępcza ma granice", en: "A fallback has limits" },
        text: {
          pl: "Gdy breaker jest otwarty, nikt nie pyta przewoźnika. Serwis powinien **sam sprawdzić** wagę i kraj, zanim poda stawkę zapasową. Płatności nie da się tak zastąpić. Można ją odłożyć **do kolejki** tylko wtedy, gdy już pierwsze wywołanie dostało odmowę (−). Po choćby jednym timeoucie (✕) **nie wiadomo, czy karta została obciążona**. Sprawdź to albo, jeśli dostawca obsługuje **idempotency key**, ponów płatność z tym samym kluczem.",
          en: "While the breaker is open, nobody asks the carrier. The service should **itself check** the weight and the country before it gives a backup rate. A payment has no such answer. It can go **to a queue** only when the very first call was already refused (−). After even one timeout (✕) **nobody knows if the card was charged**. Check it or, if the provider supports an **idempotency key**, repeat the payment with the same key.",
        },
      },
    ],
    links: [
      { title: "CircuitBreaker", source: "Resilience4j", url: R4J },
      { title: "Circuit breaker resilience strategy", source: "Polly", url: POLLY },
      { title: "Build resilient HTTP apps", source: "Microsoft", url: "https://learn.microsoft.com/en-us/dotnet/core/resilience/http-resilience" },
    ],
  },
  trial: {
    items: [
      {
        kind: "model",
        head: { pl: "Decyduje jedna próba", en: "One trial decides" },
        text: { pl: "Tu breaker przepuszcza **jedną** próbę, tak jak Polly.", en: "Here the breaker lets **one** trial through, as Polly does." },
        real: {
          pl: "Resilience4j domyślnie przepuszcza **10 prób** i liczy udział nieudanych. W bibliotece Semian próba może mieć **krótszy timeout** niż zwykłe wywołania. Gdy próba zawiedzie, kupujący czeka wtedy krócej.",
          en: "Resilience4j lets **10 trials** through by default and looks at the share that failed. In the library Semian, the trial can have a **shorter timeout** than normal calls. When the trial fails, its buyer then waits less.",
        },
      },
      {
        kind: "model",
        head: { pl: "Próbę zaczyna następne żądanie", en: "The next request starts the trial" },
        text: { pl: "Zegar jest pusty, a styk stoi, **dopóki nikt nie zapyta o cenę**. Tak działają Resilience4j i Polly.", en: "The clock is empty and the contact does not move **until somebody asks for a price**. Resilience4j and Polly work like this." },
        real: {
          pl: "We wzorcu Microsoftu i w bibliotece opossum stan zmienia **zegar**, bez żadnego żądania.",
          en: "In Microsoft's description of the pattern and in the library opossum, a **timer** changes the state, with no request.",
        },
      },
      {
        kind: "real",
        head: { pl: "Pozostali w czasie próby", en: "The others during the trial" },
        text: {
          pl: "Tu od razu dostają odmowę, jak w Resilience4j. **Semian** przepuszcza w tym stanie także inne żądania.",
          en: "Here they are refused at once, as in Resilience4j. **Semian** also lets other requests through in this state.",
        },
      },
      {
        kind: "real",
        head: { pl: "Dlaczego nie wszyscy naraz", en: "Why not all at once" },
        text: {
          pl: "Kilka prób **chroni przewoźnika, który dopiero wraca**: nie dostaje od razu całego ruchu.",
          en: "A few trials **protect a carrier that is only just back**: it does not get all the traffic at once.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Udana próba może mylić", en: "A good trial can mislead" },
        text: {
          pl: "Gdy zawodzi 90% wywołań, jedna próba ma **10% szans** zamknąć breaker za wcześnie. Taki breaker często się przełącza. Pomaga wymóg kilku udanych prób z rzędu.",
          en: "When 90% of the calls fail, one trial has a **10% chance** to close the breaker too early. Such a breaker switches often. It helps to require several good trials in a row.",
        },
      },
    ],
    links: [
      { title: "Circuit Breaker pattern", source: "Microsoft", url: AZURE },
      { title: "Your Circuit Breaker is Misconfigured", source: "Shopify Engineering", url: SHOPIFY },
      { title: "opossum", source: "Nodeshift", url: "https://github.com/nodeshift/opossum" },
    ],
  },
  copies: {
    items: [
      {
        kind: "model",
        head: { pl: "Kto rozdziela żądania", en: "Who hands out the requests" },
        text: {
          pl: "Load balancer, którego nie ma na scenie: **A, B, A, B**. Nie patrzy, o co pyta kupujący. Dlatego kopia B dostała status, a kopia A dwa pytania o cenę. Różnica między kopiami jest zwykła i mija po następnej udanej próbie. Przy innym układzie żądań otworzyłyby się **obie**.",
          en: "A load balancer that the scene does not show: **A, B, A, B**. It does not look at what the buyer asks. So copy B got a status, and copy A got two price requests. A difference between copies is normal, and it ends after the next good trial. With another mix of requests, **both** would open.",
        },
      },
      {
        kind: "real",
        head: { pl: "Jeden breaker na jednego dostawcę", en: "One breaker for one supplier" },
        text: {
          pl: "Wspólny breaker dla kilku przewoźników **odcina też zdrowego**. Każda kopia ma więc tyle breakerów, ilu ma dostawców. Kopie mogą natomiast dzielić stan: AWS Powertools dla Pythona trzyma go w DynamoDB.",
          en: "One breaker for several carriers **also cuts off a healthy one**. So each copy has as many breakers as it has suppliers. But copies can share their state: AWS Powertools for Python keeps it in DynamoDB.",
        },
      },
      {
        kind: "real",
        head: { pl: "Ta sama nazwa w Envoy", en: "The same name in Envoy" },
        text: {
          pl: "W Envoy „circuit breaking” to **limit jednoczesnych żądań**, a nie licznik błędów. Błędy liczy tam **outlier detection**, które na pewien czas wyłącza z ruchu pojedyncze serwery.",
          en: "In Envoy, “circuit breaking” is a **limit of requests at the same time**, not a count of failures. There, **outlier detection** counts failures and takes single servers out of the traffic for some time.",
        },
      },
      {
        kind: "real",
        head: { pl: "Otwarty breaker musi być widoczny", en: "An open breaker must be visible" },
        text: {
          pl: "Stawka zapasowa **ukrywa awarię**: kupujący dostaje odpowiedź, więc nikt nie zgłasza błędu. Zapisuj w logach **każdą zmianę stanu** i ustaw **alert** na otwarcie breakera.",
          en: "A backup rate **hides the failure**: the buyer gets an answer, so nobody reports an error. Log **each change of state**, and set an **alert** for a breaker that opens.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Częściowa awaria może stać się całkowitą", en: "A partial failure can become a total one" },
        text: {
          pl: "Dane dostawcy mogą leżeć w kilku częściach, czyli shardach. Gdy milczy **jeden shard**, breaker na całego dostawcę może się otworzyć i **odciąć też zdrowe**.",
          en: "A supplier can keep its data in several parts, called shards. If **one shard** is silent, a breaker for the whole supplier can open and **also cut off the healthy ones**.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Kiedy nie i ile to kosztuje", en: "When not, and what it costs" },
        text: {
          pl: "Gdy wystarcza ponawianie, breaker tylko **komplikuje system**. Dodaje drugi tryb pracy, trudny do testowania, i może wydłużyć powrót po awarii. Inne sposoby to krótszy timeout, bulkhead albo limit samych ponowień.",
          en: "When retries are enough, a breaker only **adds complexity**. It adds a second way of working that is hard to test, and it can make the recovery longer. Other ways are a shorter timeout, a bulkhead, or a limit on retries alone.",
        },
      },
    ],
    links: [
      { title: "Will circuit breakers solve my problems?", source: "Marc Brooker", url: "https://brooker.co.za/blog/2022/02/16/circuit-breakers.html" },
      { title: "Timeouts, retries, and backoff with jitter", source: "AWS", url: "https://builder.aws.com/content/3EumjoZascWd1oZiEgL8ORlv3qE/timeouts-retries-and-backoff-with-jitter" },
      { title: "Circuit breaking", source: "Envoy", url: "https://www.envoyproxy.io/docs/envoy/v1.40.0/intro/arch_overview/upstream/circuit_breaking" },
      { title: "Outlier detection", source: "Envoy", url: "https://www.envoyproxy.io/docs/envoy/v1.40.0/intro/arch_overview/upstream/outlier" },
      { title: "Circuit Breaker", source: "AWS Powertools for Python", url: "https://docs.aws.amazon.com/powertools/python/latest/utilities/circuit_breaker/" },
    ],
  },
  testing: {
    items: [
      {
        kind: "model",
        head: { pl: "Tu wystarczyłoby mniej", en: "Less would be enough here" },
        text: {
          pl: "Bez breakera żaden status nie czekałby ponad sekundę, gdyby w ciszy **z każdej pary metek przyszła tylko jedna**. Tak samo przy **timeoucie 2 s** albo **trzecim miejscu**. W teście „Zwłoka” przy timeoucie 5\u00a0s trzecie miejsce usuwa **obie szkody**, nawet bez limitu.",
          en: "With no breaker, no status would wait over a second if **only one tag of each pair** came during the silence. The same is true for **a timeout of 2 s** or **a third place**. In the test “Slow” with a 5\u00a0s timeout, a third place removes **both kinds of harm**, even with no limit.",
        },
        real: {
          pl: "Krótszy timeout to **dobry pierwszy krok**, ale musi wystarczać na zwykłą odpowiedź.",
          en: "A shorter timeout is **a good first step**, but it must leave time for a normal answer.",
        },
      },
      {
        kind: "model",
        head: { pl: "Inny ruch, inny wynik", en: "Other traffic, another result" },
        text: {
          pl: "Gdy przewoźnik milczy, przy **dwa razy większej liczbie pytań o cenę** i samym timeoucie 3 s czekają 4 statusy. Z breakerem i timeoutem 5 s czekają tylko 2. Liczba niepotrzebnych odmów przy **4\u00a0✕** zależy od chwili powrotu przewoźnika.",
          en: "With a silent carrier, **twice as many price requests** and a 3 s timeout alone, 4 statuses wait. With a breaker and a 5 s timeout, only 2 wait. With **4\u00a0✕**, the number of needless refusals depends on when the carrier returns.",
        },
      },
      {
        kind: "model",
        head: { pl: "Czego nie liczą te dwie sumy", en: "What the two totals do not count" },
        text: {
          pl: "Czekania kupujących na cenę i **wywołań do milczącego przewoźnika**. Przy timeoucie 3 s serwis bez breakera wysyła ich 4, a z breakerem 2. Żadne z nich nie dostanie odpowiedzi, nawet gdy przewoźnik wróci.",
          en: "The time that buyers wait for a price, and **the calls to the silent carrier**. With a timeout of 3 s, the service sends 4 of them with no breaker and 2 with it. None of them gets an answer, even when the carrier is back.",
        },
      },
      {
        kind: "risk",
        head: { pl: "Limit nie zastępuje breakera", en: "A limit does not replace a breaker" },
        text: {
          pl: "Limit jednoczesnych wywołań (**bulkhead**) nie zauważy, że przewoźnik milczy. Wywołanie, które się w nim zmieści, **czeka wtedy cały timeout**, a otwarty breaker odmówiłby od razu. Limit 1 wynika tu tylko z dwóch miejsc, więc odmawia też przy szybkim przewoźniku.",
          en: "A limit of simultaneous calls (**bulkhead**) does not notice that the carrier is silent. A call that fits inside it then **waits for the whole timeout**, and an open breaker would refuse at once. The limit of 1 comes only from the two places here, so it also refuses with a quick carrier.",
        },
        real: {
          pl: "Na początek weź **wywołania na sekundę w szczycie** razy czas, w którym zdrowy dostawca kończy **99% odpowiedzi**, i dodaj mały zapas. Limit musi być mniejszy niż pula, którą chronisz. W Resilience4j odmowa limitu **może liczyć się jako błąd** breakera, więc wyklucz ją w ustawieniach.",
          en: "Start from **calls per second at peak** times the time in which a healthy supplier finishes **99% of its answers**, plus a small reserve. Stay below the pool that you protect. In Resilience4j a refusal by the limit **can count as a failure** of the breaker, so exclude it in the settings.",
        },
      },
      {
        kind: "real",
        head: { pl: "To nie są gotowe ustawienia", en: "These are not settings to copy" },
        text: {
          pl: "Cztery wyniki i 6 s pasują do tej małej sceny. Microsoft ostrzega przed **za długą przerwą** i przed **zbyt szybkim** przejściem do half-open. Polly pozwala **wydłużać przerwę** po kolejnych nieudanych próbach. Przy częściowej awarii próg 100% może nie otworzyć breakera wcale.",
          en: "Four results and 6 s fit this small scene. Microsoft warns about **a wait time that is too long** and about a move to half-open that is **too quick**. Polly can **make the wait time longer** after each failed trial. In a partial failure, a threshold of 100% may never open the breaker.",
        },
      },
    ],
    links: [
      { title: "Your Circuit Breaker is Misconfigured", source: "Shopify Engineering", url: SHOPIFY },
      { title: "Using dependency isolation to contain concurrency overload", source: "AWS", url: "https://aws.amazon.com/builders-library/dependency-isolation/" },
      { title: "Configuration", source: "Netflix Hystrix", url: "https://github.com/Netflix/Hystrix/wiki/Configuration" },
    ],
  },
};

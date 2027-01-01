const crash = {
  kind: "model",
  head: { pl: "Czas awarii się nie zmienia", en: "The time of the crash does not change" },
  text: {
    pl: "Awaria zdarza się za każdym razem **w tym samym momencie**, żeby można było ją zobaczyć. Czasy tylko ilustrują zjawisko.",
    en: "The crash comes **at the same moment** each time, so that you can see it. The times only illustrate the effect.",
  },
  real: {
    pl: "Prawdziwe systemy zachowują się różnie, **zależnie od ustawień**.",
    en: "Real systems behave differently, **depending on their settings**.",
  },
};

const rabbit = {
  kind: "model",
  head: { pl: "Ack działa jak w RabbitMQ", en: "Acks work as in RabbitMQ" },
  text: {
    pl: "Broker działa tu jak kolejka RabbitMQ **z ręcznym ack**.",
    en: "The broker here works like a RabbitMQ queue **with manual acks**.",
  },
};

const acks = {
  title: { pl: "Ręczny i automatyczny ack", en: "Manual and automatic acks" },
  source: "RabbitMQ",
  url: "https://www.rabbitmq.com/docs/confirms",
};

const log = {
  title: { pl: "Relay, który czyta log transakcji", en: "A relay that reads the transaction log" },
  source: "microservices.io",
  url: "https://microservices.io/patterns/data/transaction-log-tailing.html",
};

export const interrupted = {
  items: [
    crash,
    {
      kind: "model",
      head: { pl: "Restart nie wznawia zamówienia", en: "The restart does not resume the order" },
      text: {
        pl: "Po restarcie serwis **nie wraca** tu do przerwanego zamówienia.",
        en: "After its restart, the service here **does not go back** to the interrupted order.",
      },
    },
    {
      kind: "model",
      head: { pl: "Scena pokazuje jedną z dwóch awarii", en: "The scene shows one of two failures" },
      text: {
        pl: "Serwis najpierw robi tu commit, a potem wysyła wiadomość. Drugi przypadek, **paczkę bez zamówienia**, pokazuje test „Serwis” w laboratorium.",
        en: "Here the service commits first and then sends the message. The other case, **a parcel with no order**, is in the “Service” test of the lab.",
      },
    },
  ],
  links: [],
};

export const marking = {
  items: [
    {
      kind: "model",
      head: { pl: "Co zawiera wiersz w outboxie", en: "What an outbox row holds" },
      text: {
        pl: "Scena pokazuje tylko **numer i kratkę**. Prawdziwy wiersz ma zwykle więcej kolumn, na przykład:",
        en: "The scene shows only **a number and a box**. A real row usually has more columns, for example:",
      },
      rows: [
        { label: { pl: "Własny identyfikator", en: "Its own id" }, value: { pl: "po nim konsument pozna powtórzenie", en: "the consumer uses it to spot a repeat" } },
        { label: { pl: "Numer zamówienia", en: "The order number" }, value: { pl: "klucz, który pomaga utrzymać kolejność", en: "the key that helps to keep the message order" } },
        { label: { pl: "Typ", en: "The type" }, value: { pl: "co się stało", en: "what happened" } },
        { label: { pl: "Treść", en: "The content" }, value: { pl: "dane, których potrzebuje magazyn", en: "the data that the warehouse needs" } },
      ],
    },
    {
      kind: "real",
      head: { pl: "Message relay może działać inaczej", en: "A relay can work differently" },
      text: {
        pl: "Ten message relay **oznacza wysłane wiersze** znakiem ✓. Message relay z CDC (change data capture), na przykład z narzędziem Debezium, **nie potrzebuje kratek**, bo pamięta swoje miejsce w logu.",
        en: "This relay **marks the sent rows** with a ✓. A relay with CDC (change data capture), for example with the tool Debezium, **needs no boxes**, because it remembers its place in the log.",
      },
    },
    {
      kind: "real",
      head: { pl: "Outbox trzeba czyścić", en: "The outbox needs cleanup" },
      text: {
        pl: "W prawdziwym systemie wysłane wiersze **trzeba też usuwać**. Inaczej tabela rośnie.",
        en: "In a real system, something **must also delete** the sent rows. Otherwise the table keeps growing.",
      },
    },
    {
      kind: "real",
      head: { pl: "Czasem wystarczy coś innego", en: "Sometimes something else is enough" },
      rows: [
        {
          label: { pl: "Zgubiona wiadomość nie szkodzi", en: "A lost message does no harm" },
          value: { pl: "Serwis może ją wysłać zwyczajnie po commicie, bez outboxa.", en: "The service can simply send it after the commit, with no outbox." },
        },
        {
          label: { pl: "Kolejka jest w tej samej bazie danych", en: "The queue is in the same database" },
          value: { pl: "Zamówienie i wiadomość zapisuje wtedy jedna zwykła transakcja.", en: "One ordinary transaction then saves the order and the message." },
        },
        {
          label: { pl: "Odbiorcy wystarczą same zmiany w tabeli", en: "Table changes are enough for the consumer" },
          value: { pl: "CDC może czytać samą tabelę zamówień. Odbiorca zależy wtedy od jej budowy.", en: "CDC can read the orders table itself. But then the consumer depends on its structure." },
        },
      ],
    },
    {
      kind: "risk",
      head: { pl: "Outbox ma swój koszt", en: "The outbox has a cost" },
      text: {
        pl: "Baza zapisuje **dodatkowy wiersz**, message relay trzeba utrzymywać, a magazyn dowiaduje się o zamówieniu **później**. Częste odpytywanie obciąża bazę, a rzadkie opóźnia wiadomości. CDC nie odpytuje tabeli, więc nie ma tego problemu, ale dokłada kolejne narzędzie.",
        en: "The database saves **one more row**, someone must run the relay, and the warehouse learns about the order **later**. Frequent polling loads the database, and rare polling delays the messages. CDC does not query the table, so it does not have this problem, but it adds one more tool.",
      },
    },
    {
      kind: "risk",
      head: { pl: "Dwa message relay mogą wziąć ten sam wiersz", en: "Two relays can take the same row" },
      text: {
        pl: "Wiadomość wychodzi wtedy dwa razy. W PostgreSQL pomaga rezerwacja wierszy przez **FOR UPDATE SKIP LOCKED**, ale kolejność wiadomości może się wtedy zmienić (krok 5).",
        en: "The message then goes out twice. In PostgreSQL it helps to claim the rows with **FOR UPDATE SKIP LOCKED**, but the message order can then change (step 5).",
      },
    },
    {
      kind: "risk",
      head: { pl: "Zaległości rosną po cichu", en: "The backlog grows quietly" },
      text: {
        pl: "Gdy broker albo message relay nie działa, serwis nie zgłasza błędu, a wiersze czekają. Trzeba pilnować **wieku najstarszego czekającego wiersza**.",
        en: "When the broker or the relay is down, the service reports no error, and the rows wait. Watch **the age of the oldest waiting row**.",
      },
    },
  ],
  links: [
    {
      title: { pl: "Relay, który odpytuje outbox", en: "A relay that queries the outbox" },
      source: "microservices.io",
      url: "https://microservices.io/patterns/data/polling-publisher.html",
    },
    log,
    {
      title: { pl: "Czyszczenie, koszt i inne rozwiązania", en: "Cleanup, cost and other solutions" },
      source: "Gunnar Morling",
      url: "https://www.morling.dev/blog/revisiting-the-outbox-pattern/",
    },
  ],
};

export const repeating = {
  items: [
    crash,
    {
      kind: "model",
      head: { pl: "Numer zamówienia identyfikuje wiadomość", en: "The order number identifies the message" },
      text: {
        pl: "Każde zamówienie ma **jedną wiadomość**, więc jego numer jest też identyfikatorem wiadomości.",
        en: "Each order has **one message**, so its number is also the id of the message.",
      },
      real: {
        pl: "Gdy zamówienie ma kilka wiadomości, każda potrzebuje **własnego identyfikatora**.",
        en: "When an order has several messages, each one needs **its own id**.",
      },
    },
    {
      kind: "real",
      head: { pl: "Czasem lista nie jest potrzebna", en: "Sometimes no list is needed" },
      text: {
        pl: "Drugie ustawienie stanu „opłacone” **niczego nie zmienia**, o ile stan nie zmienił się w międzyczasie. Przed tym chroni numer wersji. Drugie dodanie paczki daje dwie paczki, dlatego magazyn ma listę.",
        en: "Setting the state to “paid” again **changes nothing**, unless the state has changed in between. A version number protects against that. Adding a parcel again gives two parcels, so the warehouse has a list.",
      },
    },
    {
      kind: "risk",
      head: { pl: "At-least-once zależy od ustawień", en: "At-least-once depends on the settings" },
      text: {
        pl: "Broker musi **trwale zapisać** wiadomość, zanim potwierdzi odbiór. Konsument musi wysyłać **ack sam**, dopiero po swojej pracy. Scena pokazuje ack dopiero w kroku 4.",
        en: "The broker must **store the message durably** before it confirms it. The consumer must send **the ack itself**, only after its work. The scene shows the ack only in step 4.",
      },
    },
    {
      kind: "risk",
      head: { pl: "Identyfikator od brokera to za mało", en: "The broker's own id is not enough" },
      text: {
        pl: "Przy drugim wysłaniu broker może nadać wiadomości **nowy identyfikator**. Lista nie rozpoznałaby wtedy powtórzenia.",
        en: "On the second send, the broker can give the message **a new id**. The list would then not recognise the repeat.",
      },
    },
    {
      kind: "risk",
      head: { pl: "Exactly-once w brokerze nie wystarcza", en: "Exactly-once in the broker is not enough" },
      text: {
        pl: "Taki broker pilnuje **tylko własnych operacji**. Nie widzi zapisu w bazie magazynu, a message relay, także ten, który czyta log, może wysłać wiadomość jeszcze raz.",
        en: "Such a broker controls **only its own operations**. It does not see the write in the warehouse's database, and a relay, even one that reads the log, can send the message again.",
      },
    },
    {
      kind: "risk",
      head: { pl: "Lista chroni tylko bazę magazynu", en: "The list protects only the database" },
      text: {
        pl: "Paczka oznacza tu zmianę w bazie magazynu. Mail albo płatność wychodzi **poza tę bazę**, więc sama lista już nie wystarczy.",
        en: "The parcel stands for a change in the warehouse's own database. An email or a payment goes **outside that database**, so the list alone is not enough.",
      },
      real: {
        pl: "Wiele usług płatniczych przyjmuje **idempotency key** i samo rozpoznaje powtórzone żądanie.",
        en: "Many payment services accept **an idempotency key** and recognise a repeated request themselves.",
      },
    },
  ],
  links: [
    {
      title: { pl: "Ograniczenia brokera i listy", en: "Limits of the broker and of the list" },
      source: "Microsoft",
      url: "https://learn.microsoft.com/en-us/azure/architecture/patterns/idempotent-consumer",
    },
    acks,
    log,
  ],
};

export const committing = {
  items: [
    {
      kind: "model",
      head: { pl: "Scena pokazuje dwa warianty magazynu", en: "The scene shows two warehouse variants" },
      text: {
        pl: "Sumy nad sceną liczą **tylko wariant, który teraz gra**. Lista w magazynie zachowuje numery z obu wariantów.",
        en: "The totals above the scene count **only the variant that plays now**. The list in the warehouse keeps the numbers of both variants.",
      },
      rows: [
        { label: { pl: "Przy pierwszej wiadomości", en: "With the first message" }, value: { pl: "osobne commity paczki i numeru", en: "separate commits for the parcel and the number" } },
        { label: { pl: "Przy drugiej wiadomości", en: "With the second message" }, value: { pl: "wspólny commit", en: "one commit for both" } },
      ],
    },
    {
      ...rabbit,
      rows: [
        {
          label: "Amazon SQS",
          value: {
            pl: "Rolę ack pełni usunięcie wiadomości. Wiadomość, której konsument nie usunie, po pewnym czasie znów staje się widoczna.",
            en: "Deleting the message plays the role of the ack. If the consumer does not delete the message, it becomes visible again after some time.",
          },
        },
        {
          label: "Apache Kafka",
          value: {
            pl: "Grupa konsumentów zapisuje swoją pozycję i po awarii czyta od niej dalej.",
            en: "A consumer group saves its position, and after a crash it reads on from there.",
          },
        },
      ],
    },
    {
      kind: "real",
      head: { pl: "Nie usuwaj numeru za wcześnie", en: "Do not delete a number too early" },
      text: {
        pl: "Numer musi zostać na liście **co najmniej tak długo**, jak długo ta sama wiadomość może przyjść ponownie: od brokera, od message relay albo dużo później z dead letter queue.",
        en: "A number must stay on the list **at least as long** as the same message can come again: from the broker, from the relay, or much later from a dead letter queue.",
      },
    },
    {
      kind: "real",
      head: { pl: "Niektóre wiadomości zawsze zawodzą", en: "Some messages always fail" },
      text: {
        pl: "Bez ack taka wiadomość wracałaby bez końca. Broker może ją po kilku próbach odłożyć do **dead letter queue**. Dopóki ktoś się nią nie zajmie, brakuje paczki.",
        en: "Without an ack, such a message would come back forever. After a few tries, a broker can move it to **a dead letter queue**. Until someone deals with it, the parcel is missing.",
      },
    },
    {
      kind: "risk",
      head: { pl: "W jednej transakcji zacznij od numeru", en: "Inside one transaction, start with the number" },
      text: {
        pl: "MySQL (InnoDB) i SQLite po takim błędzie cofają **tylko polecenie INSERT**. Gdyby paczka była zapisana wcześniej, commit zostawiłby drugą paczkę. Przy dwóch osobnych commitach numer na początku **gubi paczkę**: po awarii powtórzona wiadomość jest już na liście (test „Magazyn” w laboratorium).",
        en: "After such an error, MySQL (InnoDB) and SQLite undo **only the INSERT itself**. If the parcel were saved before it, a commit would leave a second parcel. With two separate commits, the number first **loses the parcel**: after a crash the repeated message is already on the list (the “Warehouse” test of the lab).",
      },
    },
    {
      kind: "risk",
      head: { pl: "Nie każdy błąd to powtórzenie", en: "Not every error is a repeat" },
      text: {
        pl: "O powtórzeniu mówi **tylko zduplikowany klucz listy**. Gdy wyślesz ack po innym błędzie, na przykład po deadlocku albo po duplikacie w innej tabeli, **wiadomość przepadnie**.",
        en: "**Only a duplicate key of the list** means a repeat. If you send an ack after another error, for example a deadlock or a duplicate in another table, **the message is lost**.",
      },
    },
    {
      kind: "risk",
      head: { pl: "Samo sprawdzenie listy nie wystarczy", en: "Checking the list is not enough" },
      text: {
        pl: "Gdy dwie instancje magazynu dostaną tę samą wiadomość naraz, chroni dopiero **klucz główny**.",
        en: "When two instances of the warehouse get the same message at once, only **the primary key** protects you.",
      },
    },
  ],
  links: [
    acks,
    {
      title: { pl: "Czas, po którym wiadomość wraca", en: "The time after which a message returns" },
      source: "Amazon SQS",
      url: "https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/sqs-visibility-timeout.html",
    },
    {
      title: { pl: "Zapisana pozycja konsumenta", en: "The saved position of a consumer" },
      source: "Apache Kafka",
      url: "https://kafka.apache.org/44/javadoc/org/apache/kafka/clients/consumer/KafkaConsumer.html",
    },
    {
      title: { pl: "Błąd klucza cofa tylko jedno polecenie", en: "A key error undoes only one statement" },
      source: "MySQL",
      url: "https://dev.mysql.com/doc/refman/8.4/en/innodb-error-handling.html",
    },
  ],
};

export const waiting = {
  items: [
    {
      kind: "model",
      head: { pl: "Scena pokazuje dwa warianty", en: "The scene shows two variants" },
      text: {
        pl: "Sumy nad sceną liczą **tylko wariant, który teraz gra**. Czasy tylko ilustrują zjawisko.",
        en: "The totals above the scene count **only the variant that plays now**. The times only illustrate the effect.",
      },
      rows: [
        { label: { pl: "Przy pierwszej parze zamówień", en: "With the first pair of orders" }, value: { pl: "message relay nie czeka", en: "the relay does not wait" } },
        { label: { pl: "Przy drugiej parze zamówień", en: "With the second pair of orders" }, value: { pl: "message relay czeka", en: "the relay waits" } },
      ],
    },
    {
      kind: "model",
      head: { pl: "Pominięcie wiersza ma dwa warunki", en: "A row is missed under two conditions" },
      text: {
        pl: "Wiersz zostaje tu pominięty tylko wtedy, gdy transakcje **trwają równolegle**, a message relay czyta tabelę **między ich commitami**.",
        en: "Here a row is missed only when transactions **run in parallel** and the relay reads the table **between their commits**.",
      },
    },
    {
      kind: "sign",
      head: { pl: "Numer na tacy i na tabliczce", en: "The number on the tray and the plate" },
      text: {
        pl: "Numer widać już na tacy, choć wiersz dostaje go **dopiero w tabeli**. Tabliczka nie pokazuje **identyfikatora transakcji**, który pamięta czekający message relay.",
        en: "The number is on the tray already, but the row gets it **only in the table**. The plate does not show **the id of the transaction** that the waiting relay remembers.",
      },
    },
    {
      kind: "sign",
      head: { pl: "Message relay nie widzi ramki", en: "The relay does not see the orange edge" },
      text: {
        pl: "Linia i pomarańczowa ramka są **tylko dla czytelnika**.",
        en: "The line and the orange edge are **only for the reader**.",
      },
      real: {
        pl: "Message relay pyta tylko bazę, czy trwa jeszcze **starsza transakcja**. Wycofanie transakcji też kończy czekanie, a w numeracji zostaje luka.",
        en: "A relay only asks the database whether **an older transaction** still runs. A rollback ends the wait too, and leaves a gap in the numbers.",
      },
    },
    {
      kind: "risk",
      head: { pl: "Kolejność to osobny problem", en: "Message order is a separate problem" },
      text: {
        pl: "„Anulowano” może dojść przed „utworzono”, także gdy message relay czeka: sortuje po **identyfikatorze transakcji**, a nie po chwili commitu. Kolejność psują też ponowienia, kilka message relay i kilku konsumentów naraz.",
        en: "“Cancelled” can arrive before “created”, even when the relay waits. It sorts by **the id of the transaction**, not by the time of the commit. Repeats, several relays and several consumers at once also break the message order.",
      },
      real: {
        pl: "Zwykle liczy się tylko kolejność wiadomości jednego zamówienia. Pomaga **wspólny klucz** jego wiadomości, jeden message relay naraz i **numer wersji**, po którym konsument pozna starszą wiadomość.",
        en: "Usually message order matters only within one customer order. It helps to use **one key** for its messages and one relay at a time. **A version number** lets the consumer spot an older message.",
      },
    },
    {
      kind: "risk",
      head: { pl: "Nieodczytany log zajmuje dysk", en: "An unread log takes disk space" },
      text: {
        pl: "PostgreSQL trzyma log, którego message relay **jeszcze nie odczytał**.",
        en: "PostgreSQL keeps the log that the relay **has not read yet**.",
      },
    },
  ],
  links: [
    {
      title: { pl: "Pełne zapytanie, które czeka", en: "The full query that waits" },
      source: "Oskar Dudycz",
      url: "https://event-driven.io/en/ordering_in_postgres_outbox/",
    },
    {
      title: { pl: "Klucz, który utrzymuje kolejność", en: "The key that keeps messages in order" },
      source: "Debezium",
      url: "https://debezium.io/documentation/reference/stable/transformations/outbox-event-router.html",
    },
    {
      title: { pl: "Ta sama pułapka w konektorze JDBC", en: "The same trap in the JDBC connector" },
      source: "Confluent",
      url: "https://docs.confluent.io/kafka-connectors/jdbc/current/source-connector/overview.html",
    },
    {
      title: { pl: "Log, który czeka na odczyt", en: "The log that waits for its reader" },
      source: "PostgreSQL",
      url: "https://www.postgresql.org/docs/current/logicaldecoding-explanation.html",
    },
  ],
};

export const testing = {
  items: [
    {
      kind: "model",
      head: crash.head,
      text: {
        pl: "Awaria zdarza się tu zawsze **w tej samej sekundzie**. Spóźniony commit też. W teście „Serwis” wybierasz, **czy commit już wtedy był**. Czasy tylko ilustrują zjawisko.",
        en: "The crash always comes **at the same second** here. So does the late commit. In the test “Service” you choose **whether the commit came before it**. The times only illustrate the effect.",
      },
    },
    {
      kind: "model",
      head: { pl: "Awaria nie zawsze szkodzi", en: "Not every crash does harm" },
      text: {
        pl: "Magazyn pada tu **zaraz po pierwszym commicie**. Serwisowi bez outboxa szkodzi awaria **między commitem a wysłaniem**, w dowolnej kolejności. Tak samo szkodzi nieudane wysłanie albo nieudany commit, nawet bez awarii serwisu.",
        en: "Here the warehouse crashes **right after its first commit**. A crash **between the commit and the send**, in either order, harms the service with no outbox. A failed send or a failed commit does the same harm, even when the service does not crash.",
      },
      rows: [
        {
          label: { pl: "Awaria serwisu, po której nic nie zostaje", en: "A crash of the service that leaves nothing" },
          value: {
            pl: "Dane są spójne, ale kupujący nie dostał potwierdzenia i może zamówić jeszcze raz.",
            en: "The data is consistent, but the buyer got no confirmation and can order again.",
          },
        },
        {
          label: { pl: "Awaria magazynu przed pierwszym commitem", en: "A crash of the warehouse before its first commit" },
          value: {
            pl: "Nic nie zostaje. Magazyn zaczyna od nowa, gdy wiadomość przyjdzie jeszcze raz.",
            en: "Nothing is left. The warehouse starts again when the message comes once more.",
          },
        },
        {
          label: { pl: "Awaria magazynu po drugim z dwóch commitów", en: "A crash of the warehouse after the second of two commits" },
          value: { pl: "Też nie szkodzi, bo paczka i numer są już zapisane.", en: "It does no harm either, because the parcel and the number are already saved." },
        },
      ],
    },
    {
      kind: "model",
      head: { pl: "Pominięcie zależy od chwili odczytu", en: "A miss depends on the time of the read" },
      text: {
        pl: "Message relay, który nie czeka, pomija wiersz tylko wtedy, gdy czyta tabelę **między commitami** obu zamówień.",
        en: "Without the wait, the relay misses a row only when it reads the table **between the two orders' commits**.",
      },
    },
    {
      kind: "model",
      head: { pl: "Sam numer nie wystarczy", en: "The number alone is not enough" },
      text: {
        pl: "W teście „Relay” ten, który czeka, pamięta też **identyfikator transakcji**, jak w kroku 5.",
        en: "In the “Relay” test, the one that waits also remembers **the id of the transaction**, as in step 5.",
      },
    },
    rabbit,
    {
      kind: "risk",
      head: { pl: "Wspólny commit obejmuje jedną bazę", en: "One commit covers one database" },
      text: {
        pl: "Mail albo płatność wychodzi **poza bazę magazynu**.",
        en: "An email or a payment goes **outside the warehouse's own database**.",
      },
    },
    {
      kind: "risk",
      head: { pl: "Kupujący może zamówić drugi raz", en: "The buyer can order a second time" },
      text: {
        pl: "Gdy serwis padnie po commicie, kupujący **nie dostaje potwierdzenia**. Jeśli zamówi jeszcze raz, powstanie drugie zamówienie i druga paczka, a lista w magazynie tego nie wykryje. Chroni przed tym **idempotency key** w żądaniu do serwisu.",
        en: "When the service crashes after the commit, the buyer **gets no confirmation**. A second try makes a second order and a second parcel, and the list in the warehouse does not notice it. **An idempotency key** in the request to the service protects against this.",
      },
    },
  ],
  links: [
    {
      title: { pl: "Żądanie, które wolno powtórzyć", en: "A request that is safe to repeat" },
      source: "Amazon Builders' Library",
      url: "https://aws.amazon.com/builders-library/making-retries-safe-with-idempotent-APIs/",
    },
  ],
};

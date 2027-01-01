import { MODEL } from "../traffic.js";

const HEALTH_DOCS = "https://docs.aws.amazon.com/elasticloadbalancing/latest/application/target-group-health-checks.html";
const REMOVAL_DOCS = "https://docs.aws.amazon.com/elasticloadbalancing/latest/application/edit-target-group-attributes.html";

const clients = {
  id: "clients",
  kind: "clients",
  label: { pl: "klienci", en: "clients" },
  about: { pl: "źródło ruchu", en: "traffic source" },
  rows: ["sending"],
};
const lb = {
  id: "lb",
  kind: "lb",
  label: "load balancer",
  about: { pl: "rozdziela żądania między serwery", en: "spreads requests over the servers" },
  rows: ["algorithm", "healthy"],
};
const app = (n) => ({
  id: `app-${n}`,
  kind: "server",
  label: `app-${n}`,
  about: { pl: "serwer aplikacji", en: "application server" },
  rows: ["state", "waiting", "served", "dropped"],
});

const entry = { id: "c-lb", from: "clients", to: "lb" };
const wired = (servers) => servers.map(({ id }) => ({ id: `lb-${id}`, from: "lb", to: id }));
const balanced = (servers, rate, algorithm) => {
  const links = wired(servers);
  return { entities: [clients, lb, ...servers], links: [entry, ...links], balancer: { entry: entry.id, rate, algorithm, routes: new Map(links.map((link) => [link.to, link.id])) } };
};

const three = [app(1), app(2), app(3)];
const MOST = 5;
const FULL = Math.round(MODEL.maxWaiting / MODEL.serviceRate);

const algorithms = [
  { id: "round robin", name: "Round\nrobin", title: { pl: "Load balancer wybiera serwery po kolei", en: "The load balancer picks the servers in turn" } },
  { id: "least connections", name: "Least\nconnections", title: { pl: "Load balancer wybiera serwer z najmniejszą liczbą żądań w toku", en: "The load balancer picks the server with the fewest requests in progress" } },
];

const lab = {
  controls: [
    {
      id: "algorithm",
      kind: "segments",
      start: "round robin",
      name: { pl: "Algorytm", en: "Algorithm" },
      title: { pl: "Algorytm load balancera", en: "Algorithm of the load balancer" },
      options: algorithms,
    },
    {
      id: "rate",
      kind: "slider",
      start: 6,
      min: 1,
      max: 16,
      name: { pl: "Ruch", en: "Traffic" },
      unit: { pl: { one: "żądanie/s", few: "żądania/s", many: "żądań/s", other: "żądania/s" }, en: { one: "request/s", other: "requests/s" } },
    },
    {
      id: "servers",
      kind: "stepper",
      glyph: "server",
      start: 3,
      min: 1,
      max: MOST,
      name: { pl: "Serwery", en: "Servers" },
      less: { pl: "Usuń serwer", en: "Remove a server" },
      more: { pl: "Dodaj serwer", en: "Add a server" },
    },
  ],
  widest: { servers: MOST },
  step({ servers: count, rate, algorithm }) {
    const servers = Array.from({ length: count }, (_, i) => ({ ...app(i + 1), hand: "break" }));
    return {
      chapter: "experiment",
      title: { pl: "Zepsuj serwer i patrz", en: "Break a server and watch" },
      lead: algorithms.find(({ id }) => id === algorithm).title,
      body: {
        pl: [
          "Ustaw ruch suwakiem. Kliknij serwer, żeby go zepsuć albo naprawić, a z klawiszem Shift, żeby go spowolnić.",
          `Zepsuj jeden z trzech serwerów. Load balancer nie wie o tym od razu: żądania do zepsutego serwera kończą się błędem, aż health checki oznaczą go jako niezdrowy. Dwa pozostałe serwery obsłużą najwyżej ${2 * MODEL.serviceRate} żądań/s, czyli dokładnie tyle, ile wynosi ruch na starcie. Ustaw 8, a ich kolejki się zapełnią.`,
        ],
        en: [
          "Set the traffic with the slider. Click a server to break or repair it. Shift-click a server to slow it down.",
          `Break one of the three servers. The load balancer does not know at once: requests to the broken server fail until the health checks mark it unhealthy. The other two servers can serve at most ${2 * MODEL.serviceRate} requests/s, which is exactly the traffic at the start. Set 8, and their queues fill.`,
        ],
      },
      touch: {
        pl: "Ustaw ruch suwakiem. Dotknij serwera, a potem „Zepsuj serwer” albo „Spowolnij serwer”.",
        en: "Set the traffic with the slider. Tap a server, then “Break server” or “Slow server down”.",
      },
      watch: {
        pl: ["Kropki, które stoją przed serwerem jak w korku, to jego kolejka: żądania, które czekają. Rośnie, gdy ruch jest większy, niż serwery mogą obsłużyć.", "Gdy kolejka jest pełna, serwer świeci na pomarańczowo i odrzuca nowe żądania: pokazuje to bursztynowy znak z kreską.", "Gdy zepsujesz serwer, żądania z jego kolejki przepadają: kropki robią się czerwone i znikają.", "Spowolnij jeden serwer. Round robin nadal wysyła mu co trzecie żądanie, więc jego kolejka się zapełnia. Least connections wysyła mu mniej, a resztę dostają szybsze serwery."],
        en: ["Dots that stand in front of a server, like cars in a traffic jam, are its queue: requests that wait. It grows when traffic is more than the servers can serve.", "When a queue is full, the server glows orange and rejects new requests: an amber sign with a dash shows this.", "When you break a server, the requests in its queue are lost: the dots turn red and fade.", "Slow down one server. Round robin still sends it one request in three, so its queue fills. Least connections sends it less, and the faster servers get the rest."],
      },
      alt: {
        pl: "Load balancer rozdziela żądania między serwery.",
        en: "The load balancer spreads the requests over the servers.",
      },
      invite: {
        pl: "Włącz odtwarzanie, a potem zepsuj albo spowolnij jeden z nich.",
        en: "Press play, then break a server or slow it down.",
      },
      note: "lab",
      scene: { ...balanced(servers, rate, algorithm), still: 7 },
    };
  },
};

export default {
  id: "load-balancing",
  lab,
  names: {
    clients: { pl: "klienci", en: "clients" },
    lb: { pl: "load balancer", en: "load balancer" },
    "app-3": { pl: "app-3", en: "app-3" },
  },
  title: "Load balancing",
  trouble: { pl: "Jeden serwer pada i wszystko staje.", en: "One server fails and everything stops." },
  summary: {
    pl: "Jak jeden adres rozkłada ruch na pulę serwerów i omija te, które padły.",
    en: "How one address spreads traffic over a pool of servers and routes around the ones that fail.",
  },
  words: "równoważenie obciążenia, przeciążenie, kolejki, failover, least connections",
  minutes: 5,
  level: { pl: "Podstawowy", en: "Fundamentals" },
  steps: [
    {
      short: { pl: "Jeden serwer", en: "One server" },
      chapter: "problem",
      title: { pl: "Jeden serwer na granicy możliwości", en: "One server at its limit" },
      body: {
        pl: [
          "Wszyscy klienci wysyłają żądania do jednego serwera aplikacji. Przy małym ruchu to wystarcza.",
          "Gdy ruch rośnie, serwer nie nadąża: żądania czekają w kolejce, a czas odpowiedzi rośnie. Serwer jest też single point of failure: gdy padnie, żaden inny serwer nie przejmie żądań.",
        ],
        en: [
          "All clients send their requests to one application server. With little traffic, this is enough.",
          "When traffic grows, the server cannot keep up: requests wait in a queue and response times grow. The server is also a single point of failure: when it fails, no other server can take the requests.",
        ],
      },
      takeaway: {
        pl: "Jeden serwer to jednocześnie limit wydajności i single point of failure.",
        en: "One server is both a capacity limit and a single point of failure.",
      },
      watch: {
        pl: [
          `Każde żądanie trafia do app-1. Te, które czekają, stoją przed nim jak w korku: w pełnej kolejce około ${FULL} sekund, choć sama obsługa trwa 1/${MODEL.serviceRate} sekundy.`,
          "Gdy kolejka się zapełni, app-1 świeci na pomarańczowo: jest przeciążony. Odrzuca wtedy mniej więcej co trzecie żądanie i pokazuje to bursztynowy znak z kreską.",
          "W laboratorium zostaw jeden serwer i zepsuj go: każde żądanie kończy się błędem.",
        ],
        en: [
          `Every request goes to app-1. Those that wait stand in front of it, like cars in a traffic jam: about ${FULL} seconds in a full queue, for work that takes 1/${MODEL.serviceRate} of a second.`,
          "When the queue is full, app-1 glows orange: it is overloaded. It then rejects about one request in three, and an amber sign with a dash shows this.",
          "In the lab, keep one server and break it: every request ends in an error.",
        ],
      },
      alt: {
        pl: "app-1 jest przeciążony: jego kolejka jest pełna, a nowe żądanie zostało odrzucone.",
        en: "app-1 is overloaded: its queue is full, and a new request was rejected.",
      },
      invite: {
        pl: "Włącz odtwarzanie, żeby zobaczyć, jak kolejka rośnie.",
        en: "Press play to see the queue grow.",
      },
      proof: [
        {
          claim: {
            pl: "Usługa oparta na jednym serwerze ma single point of failure, nawet gdy ten serwer obsłużyłby cały ruch.",
            en: "A service that relies on one server has a single point of failure, even when that server could handle all the load.",
          },
          quote: "But even if we did have a supercomputer that was somehow able to handle all these requests (imagine the network connectivity such a configuration would require!), we still wouldn’t employ a strategy that relied upon a single point of failure; when you’re dealing with large-scale systems, putting all your eggs in one basket is a recipe for disaster.",
          source: 0,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Gdy serwerowi brakuje wydajności, jego kolejki się zapełniają, a czas odpowiedzi rośnie.",
            en: "When a server does not have enough capacity, its queues fill and latency grows.",
          },
          quote: "If there is insufficient capacity to handle all the requests at steady state, the server will saturate its queues. This means that latency increases (the requests are queued for longer amounts of time) and the queue uses more memory.",
          source: 1,
          part: ["takeaway", 1],
        },
        {
          claim: {
            pl: "Serwer radzi sobie z ruchem do granicy swoich możliwości; powyżej niej coś musi ustąpić.",
            en: "A server copes with the load up to what it can handle; beyond that, something has to give.",
          },
          quote: "Running out of a resource can result in higher latency, elevated error rates, or the substitution of lower-quality results. These are in fact desired effects of running out of resources: something eventually needs to give as the load increases beyond what a server can handle.",
          source: 1,
          part: 0,
        },
      ],
      note: "single",
      scene: {
        entities: [clients, app(1)],
        links: [{ id: "c-1", from: "clients", to: "app-1" }],
        flows: [{ route: ["c-1"], rate: MODEL.clientRate }],
        still: 9.1,
      },
    },
    {
      short: "Round robin",
      chapter: "solution",
      title: { pl: "Load balancer przed pulą serwerów", en: "A load balancer in front of a server pool" },
      body: {
        pl: [
          "Dodajemy dwa serwery, a przed całą pulą stawiamy load balancer. Klienci znają tylko jego adres. Teraz to on jest single point of failure, dlatego w prawdziwym systemie powinien działać w co najmniej dwóch instancjach.",
          "Load balancer przekazuje każde żądanie do jednego serwera z puli. Algorytm round robin rozkłada żądania równo i wybiera serwery po kolei: app-1, app-2, app-3 i od nowa. Liczy żądania, a nie pracę, więc wystarcza, gdy żądania są podobnie kosztowne, a serwery równie wydajne.",
        ],
        en: [
          "We add two servers and put a load balancer in front of the whole pool. Clients know only its address. Now the load balancer is the single point of failure, so in a real system it should run as at least two instances.",
          "The load balancer forwards each request to one server in the pool. The round robin algorithm spreads requests evenly and picks the servers in turn: app-1, app-2, app-3, then again. It counts requests, not work, so it is enough when the requests cost about the same and the servers are equally fast.",
        ],
      },
      takeaway: {
        pl: "Pulę serwerów można powiększać bez żadnych zmian po stronie klientów.",
        en: "You can grow the server pool with no changes on the client side.",
      },
      watch: {
        pl: ["Żądania idą po kolei do app-1, app-2 i app-3, więc każdy serwer dostaje tyle samo.", "Ruch jest taki sam jak w kroku 1, ale nic nie czeka w kolejkach."],
        en: ["Requests go to app-1, app-2 and app-3 in turn, so each server gets the same share.", "The traffic is the same as in step 1, but nothing waits in the queues."],
      },
      alt: {
        pl: "Load balancer wysyła żądania po kolei do app-1, app-2 i app-3, a w kolejkach nic nie czeka.",
        en: "The load balancer sends requests to app-1, app-2 and app-3 in turn, and nothing waits in the queues.",
      },
      invite: {
        pl: "Włącz odtwarzanie, żeby zobaczyć ruch.",
        en: "Press play to see the traffic.",
      },
      proof: [
        {
          claim: {
            pl: "Klienci znają tylko jeden adres, a współdzieli go wiele urządzeń.",
            en: "Clients know only one address, and many devices share it.",
          },
          quote: "Virtual IP addresses (VIPs) are not assigned to any particular network interface. Instead, they are usually shared across many devices. However, from the user’s perspective, the VIP remains a single, regular IP address.",
          source: 0,
          part: 0,
        },
        {
          claim: {
            pl: "Prawdziwy system nie powinien polegać na single point of failure.",
            en: "A real system should not rely on a single point of failure.",
          },
          quote: "Even in an ideal world, relying on an infrastructure with a single point of failure is a bad idea.",
          source: 0,
          part: 0,
        },
        {
          claim: {
            pl: "Load balancer przekazuje każde żądanie do jednego serwera z puli.",
            en: "The load balancer forwards each request to one server in the pool.",
          },
          quote: "By default, an Application Load Balancer routes each request independently to a registered target based on the chosen load-balancing algorithm.",
          source: 2,
          part: 1,
        },
        {
          claim: {
            pl: "Algorytm round robin rozkłada żądania równo i wybiera serwery po kolei.",
            en: "The round robin algorithm spreads requests evenly and picks the servers in turn.",
          },
          quote: "The round robin routing algorithm routes requests evenly across healthy targets in the target group, in a sequential order.",
          source: 2,
          part: 1,
          lead: 6,
        },
        {
          claim: {
            pl: "Round robin stosuje się zwykle wtedy, gdy żądania są podobnie złożone, serwery mają podobną wydajność albo każdy serwer ma dostać tyle samo żądań.",
            en: "Round robin is commonly used when the requests are similar in complexity, the servers are similar in capacity, or each server must get the same number of requests.",
          },
          quote: "This algorithm is commonly used when the requests being received are similar in complexity, the registered targets are similar in processing capability, or if you need to distribute requests equally among targets.",
          source: 2,
          part: 1,
        },
        {
          claim: {
            pl: "Pulę serwerów można powiększać bez wiedzy klientów.",
            en: "You can grow the server pool without the clients knowing.",
          },
          quote: "In theory, this practice allows us to hide implementation details (such as the number of machines behind a particular VIP) and facilitates maintenance, because we can schedule upgrades or add more machines to the pool without the user knowing.",
          source: 0,
          part: "takeaway",
        },
      ],
      note: "pool",
      scene: {
        entities: [clients, lb, ...three],
        links: [entry, ...wired(three)],
        flows: [{ route: [entry.id, wired(three).map(({ id }) => id)], rate: MODEL.clientRate }],
        still: 7,
      },
    },
    {
      short: "Health check",
      chapter: "failure",
      title: { pl: "Load balancer omija zepsuty serwer", en: "The load balancer routes around a broken server" },
      body: {
        pl: [
          "Load balancer w stałych odstępach czasu wysyła do każdego serwera health check: krótkie żądanie, które sprawdza, czy serwer odpowiada poprawnie i na czas.",
          "Gdy app-3 pada, load balancer nie wie o tym od razu, więc część żądań może skończyć się błędem. Po ustalonej liczbie nieudanych health checków z rzędu load balancer oznacza app-3 jako niezdrowy i omija go, aż app-3 znów przejdzie health checki.",
        ],
        en: [
          "At a fixed interval, the load balancer sends each server a health check. This short request tests whether the server answers correctly and in time.",
          "When app-3 fails, the load balancer does not know at once, so some requests can end in an error. After a set number of failed checks in a row, the load balancer marks app-3 unhealthy. It sends app-3 no traffic until app-3 passes its health checks again.",
        ],
      },
      takeaway: {
        pl: "Gdy jeden serwer pada, pozostałe obsłużą cały ruch, o ile mają zapas wydajności.",
        en: "When one server fails, the others can serve all the traffic, if they have spare capacity.",
      },
      watch: {
        pl: [
          "Zielone pierścienie to health checki. Wyniki trzech ostatnich widać na serwerze: zielona kropka to udany, czerwony romb to nieudany.",
          "app-3 pada: żądania kończą się tam czerwonym znakiem X, a health checki czerwonym rombem.",
          "Czerwona przerywana linia: load balancer uznał app-3 za niezdrowy. Trafiają tam jeszcze tylko żądania wysłane wcześniej i health checki.",
        ],
        en: [
          "Green rings are health checks. Each server shows the results of the last three: a green dot is a pass, a red diamond is a fail.",
          "app-3 fails: requests end there in a red X, and health checks in a red diamond.",
          "The dashed red line: the load balancer has marked app-3 unhealthy. Only requests sent earlier and health checks still arrive there.",
        ],
      },
      alt: {
        pl: "app-3 padł i kilka żądań skończyło się błędem. Ruch idzie już tylko do app-1 i app-2.",
        en: "app-3 failed, and a few requests ended in an error. Traffic now goes only to app-1 and app-2.",
      },
      invite: {
        pl: "Włącz odtwarzanie, żeby zobaczyć awarię od początku.",
        en: "Press play to see the failure from its start.",
      },
      proof: [
        {
          claim: {
            pl: "Load balancer w stałych odstępach czasu wysyła health check do każdego serwera.",
            en: "The load balancer sends a health check to each server at a fixed interval.",
          },
          quote: "The load balancer sends a health check request to each registered target every HealthCheckIntervalSeconds seconds, using the specified port, protocol, and health check path.",
          source: 3,
          part: 0,
        },
        {
          claim: {
            pl: "Load balancer sprawdza kod odpowiedzi: tylko ustalone kody oznaczają, że serwer odpowiedział poprawnie.",
            en: "The load balancer checks the response code: only the configured codes mean that the server answered correctly.",
          },
          quote: "The codes to use when checking for a successful response from a target.",
          source: 3,
          part: 0,
        },
        {
          claim: {
            pl: "Serwer, który nie odpowie na czas, nie przechodzi health checku.",
            en: "A server that does not answer in time fails the health check.",
          },
          quote: "The amount of time, in seconds, during which no response from a target means a failed health check.",
          source: 3,
          part: 0,
        },
        {
          claim: {
            pl: "Po ustalonej liczbie nieudanych health checków z rzędu load balancer wyłącza serwer z obsługi ruchu, aż serwer znów przejdzie health checki.",
            en: "After a set number of failed checks in a row, the load balancer takes the server out of service. The server returns when it passes its health checks again.",
          },
          quote: "If the health checks exceed UnhealthyThresholdCount consecutive failures, the load balancer takes the target out of service. When the health checks exceed HealthyThresholdCount consecutive successes, the load balancer puts the target back in service.",
          source: 3,
          part: 1,
        },
        {
          claim: {
            pl: "Po ustalonej liczbie nieudanych health checków z rzędu load balancer oznacza serwer jako niezdrowy.",
            en: "After a set number of failed checks in a row, the load balancer marks the server unhealthy.",
          },
          quote: "The number of consecutive failed health checks required before considering a target unhealthy.",
          source: 3,
          part: 1,
        },
        {
          claim: {
            pl: "Gdy część systemu pada, jej ruch przejmuje reszta. Bez zapasu wydajności reszta też przestaje działać poprawnie.",
            en: "When a part of a system fails, the rest takes over its traffic. Without spare capacity, the rest stops working correctly too.",
          },
          quote: "If cluster B fails (Figure 22-3), requests to cluster A increase to 1,200 QPS. The frontends in A are not able to handle requests at 1,200 QPS, and therefore start running out of resources, which causes them to crash, miss deadlines, or otherwise misbehave.",
          source: 1,
          part: "takeaway",
          lead: 4,
        },
        {
          claim: {
            pl: "Load balancer kieruje ruch tylko do zdrowych serwerów.",
            en: "The load balancer sends traffic only to the healthy servers.",
          },
          quote: "Each load balancer node routes requests only to the healthy targets in the enabled Availability Zones for the load balancer.",
          source: 3,
          part: 1,
        },
      ],
      note: "checks",
      scene: {
        ...balanced(three, MODEL.clientRate),
        breaks: "app-3",
        still: 13.05,
      },
    },
  ],
  checked: "2026-12-26",
  sources: [
    { title: "Google SRE Book: Load Balancing at the Frontend", url: "https://sre.google/sre-book/load-balancing-frontend/" },
    { title: "Google SRE Book: Addressing Cascading Failures", url: "https://sre.google/sre-book/addressing-cascading-failures/" },
    {
      title: "AWS: Edit target group attributes for your Application Load Balancer (routing algorithm)",
      url: REMOVAL_DOCS,
    },
    {
      title: "AWS: Health checks for Application Load Balancer target groups",
      url: HEALTH_DOCS,
    },
  ],
};

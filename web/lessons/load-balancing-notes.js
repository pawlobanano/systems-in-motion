import { MODEL } from "../traffic.js";
import { NUMBERS } from "../words.js";

const rows = {
  sends: {
    label: { pl: "Klienci wysyłają", en: "The clients send" },
    value: { pl: `${NUMBERS.pl.format(MODEL.clientRate)} żądania/s w każdym kroku`, en: `${NUMBERS.en.format(MODEL.clientRate)} requests/s in each step` },
  },
  serves: {
    label: { pl: "Serwer obsługuje", en: "A server completes" },
    value: { pl: `${MODEL.serviceRate} żądania/s, po jednym naraz`, en: `${MODEL.serviceRate} requests/s, one at a time` },
  },
  speeds: {
    label: { pl: "Serwer obsługuje", en: "A server completes" },
    value: { pl: `${MODEL.serviceRate} żądania/s, a spowolniony ${MODEL.slowRate}`, en: `${MODEL.serviceRate} requests/s, or ${MODEL.slowRate} when slowed` },
  },
  holds: {
    label: { pl: "W kolejce czeka", en: "Its queue holds" },
    value: { pl: `najwyżej ${MODEL.maxWaiting} żądań`, en: `at most ${MODEL.maxWaiting} requests` },
  },
  rejects: {
    label: { pl: "Gdy kolejka jest pełna", en: "When the queue is full" },
    value: { pl: "serwer odrzuca nowe żądanie", en: "the server rejects a new request" },
  },
  breaks: {
    label: { pl: "app-3 pada", en: "app-3 fails" },
    value: { pl: `co ${MODEL.breakEvery} s, na ${MODEL.brokenFor} s`, en: `every ${MODEL.breakEvery} s, for ${MODEL.brokenFor} s` },
  },
  checks: {
    label: { pl: "Load balancer sprawdza każdy serwer", en: "The load balancer checks each server" },
    value: { pl: `co ${NUMBERS.pl.format(MODEL.checkEvery)} s, jeden po drugim`, en: `every ${NUMBERS.en.format(MODEL.checkEvery)} s, one after the other` },
  },
  stops: {
    label: { pl: "Przestaje kierować do niego ruch", en: "It stops sending traffic to a server" },
    value: { pl: `po ${MODEL.unhealthyAfter} nieudanych sprawdzeniach z rzędu`, en: `after ${MODEL.unhealthyAfter} failed checks in a row` },
  },
  returns: {
    label: { pl: "Znów kieruje do niego ruch", en: "It sends traffic to the server again" },
    value: { pl: `po ${MODEL.healthyAfter} udanych sprawdzeniach z rzędu`, en: `after ${MODEL.healthyAfter} passed checks in a row` },
  },
};

const numbers = (...names) => ({
  kind: "model",
  head: { pl: "Liczby są tylko przykładem", en: "The numbers are only examples" },
  text: {
    pl: "Te wartości tylko ilustrują zjawisko. Prawdziwe systemy zachowują się różnie, **zależnie od ustawień**.",
    en: "These values only illustrate the effect. Real systems behave differently, **depending on their settings**.",
  },
  rows: names.map((name) => rows[name]),
});

const even = {
  kind: "model",
  head: { pl: "Ruch jest tu idealnie równy", en: "The traffic is perfectly even" },
  text: {
    pl: "Żądania przychodzą **w równych odstępach**, a każde zajmuje serwerowi tyle samo czasu.",
    en: "Requests arrive **at equal intervals**, and each one takes the server the same time.",
  },
  real: {
    pl: "Ruch i żądania są nierówne, więc kolejka tworzy się **jeszcze przed limitem wydajności**.",
    en: "Traffic and requests are uneven, so a queue forms **even below the capacity limit**.",
  },
};

const reserve = {
  ...even,
  real: {
    pl: `${even.real.pl} Planuj pulę **z zapasem**, także na awarię jednego serwera.`,
    en: `${even.real.en} Plan the pool **with spare capacity**, also for the failure of one server.`,
  },
};

const spare = {
  kind: "model",
  head: { pl: "Load balancer jest tu tylko jeden", en: "There is only one load balancer" },
  text: {
    pl: "W tej scenie load balancer **nigdy nie pada**, więc jeden wystarcza.",
    en: "In this scene the load balancer **never fails**, so one is enough.",
  },
  real: {
    pl: "Zwykle działają co najmniej dwie instancje. Gdy jedna pada, **druga przejmuje jej adres** (virtual IP). Inny sposób: DNS podaje klientom **adresy kilku instancji**. Klienci pamiętają je jednak przez pewien czas (w AWS 60 s), więc zmiana dociera do nich z opóźnieniem.",
    en: "Usually there are at least two instances. When one fails, **the other takes over its address** (a virtual IP). Another way: DNS gives the clients **the addresses of several instances**. But the clients keep them for some time (60 s in AWS), so a change reaches them late.",
  },
};

const uneven = {
  kind: "real",
  head: { pl: "Gdy żądania lub serwery nie są równe", en: "When requests or servers are not equal" },
  text: {
    pl: "Gdy żądania różnią się kosztem, lepiej wybierać serwer, który ma **najmniej żądań lub połączeń w toku**: „least outstanding requests” w AWS albo „least_conn” w NGINX. Uwaga: zepsuty serwer, który szybko zwraca błędy, ściąga wtedy najwięcej ruchu. Oba algorytmy porównasz w laboratorium **na spowolnionym serwerze** (tej pułapki prawie tam nie widać). Gdy to serwery różnią się wydajnością, nadaj im **wagi**: mocniejszy dostaje wtedy więcej żądań.",
    en: "When requests differ in cost, it is better to pick the server with **the fewest requests or connections in progress**: “least outstanding requests” in AWS or “least_conn” in NGINX. Take care: a broken server that fails fast then attracts the most traffic. You can compare both algorithms in the lab **on a slowed server** (this trap hardly shows there). When the servers differ in capacity, give them **weights**: a stronger one then gets more requests.",
  },
};

const session = {
  kind: "risk",
  head: { pl: "Sesja w pamięci jednego serwera", en: "A session in one server's memory" },
  text: {
    pl: "Kolejne żądania jednego klienta trafiają **do różnych serwerów**. Sesję trzymaj więc poza nimi, na przykład we wspólnej bazie. Sticky sessions trzymają klienta przy jednym serwerze, ale gdy ten serwer padnie, **sesja przepada**.",
    en: "The requests of one client go **to different servers**. So keep the session outside them, for example in a shared database. Sticky sessions keep a client on one server, but when that server fails, **the session is lost**.",
  },
};

const database = {
  kind: "risk",
  head: { pl: "Wspólna baza danych też ma limit", en: "A shared database has a limit too" },
  text: {
    pl: "Gdy to ona nie nadąża, **większa pula nie pomoże**. Nowe serwery mogą ją tylko bardziej obciążyć.",
    en: "When the database cannot keep up, **a larger pool does not help**. New servers can only add to its load.",
  },
};

const oneWay = {
  kind: "model",
  head: { pl: "Scena nie pokazuje odpowiedzi", en: "The scene does not show responses" },
  text: { pl: "Kropka znika, gdy serwer **obsłuży żądanie**.", en: "A dot goes away when the server **has served the request**." },
  real: {
    pl: "Odpowiedź wraca przez load balancer HTTP. Serwer widzi **jego adres IP**, a adres klienta ma w nagłówku X-Forwarded-For. Klient może ten nagłówek sfałszować, więc ufaj **tylko wpisowi, który dodał twój load balancer**.",
    en: "The response returns through the HTTP load balancer. The server sees **its IP address**, and has the client's address in the X-Forwarded-For header. A client can forge this header, so trust **only the entry that your load balancer added**.",
  },
};

const connections = {
  kind: "real",
  head: { pl: "Długie połączenia mogą zepsuć równy podział", en: "Long connections can break the even split" },
  text: {
    pl: "Load balancer TCP (layer 4) wybiera serwer **raz na połączenie**, więc wszystkie żądania jednego połączenia gRPC trafiają do jednego serwera. Połączenie WebSocket zostaje przy jednym serwerze **także za load balancerem HTTP** (layer 7).",
    en: "A TCP load balancer (layer 4) picks a server **once per connection**, so all requests of one gRPC connection go to one server. A WebSocket connection stays on one server **behind an HTTP load balancer too** (layer 7).",
  },
};

const passive = {
  kind: "real",
  head: { pl: "NGINX Open Source nie wysyła health checków", en: "NGINX Open Source sends no health checks" },
  text: {
    pl: "Uczy się z błędów **prawdziwych żądań** (passive health checks). Health checki w stałych odstępach wysyła NGINX Plus.",
    en: "It learns from the errors of **real requests** (passive health checks). NGINX Plus sends health checks at a fixed interval.",
  },
};

const shared = {
  kind: "risk",
  head: { pl: "Health check może wyłączyć całą pulę", en: "A health check can take out the whole pool" },
  text: {
    pl: "Gdy health check sprawdza wspólną bazę, przez jej awarię **wszystkie serwery** naraz stają się niezdrowe. Bezpieczniej sprawdzać, czy **aplikacja na serwerze odpowiada poprawnie**, ale bez sięgania do wspólnej bazy. Sam otwarty port to za mało.",
    en: "When a health check tests a shared database, a failure of the database makes **all servers** unhealthy at once. It is safer to test whether **the application on the server answers correctly**, but without the shared database. An open port alone is not enough.",
  },
  real: {
    pl: "Gdy żaden serwer nie jest zdrowy, AWS Application Load Balancer wysyła ruch **do wszystkich** (fail open). To nie wystarczy, gdy baza tylko zwalnia: serwery mogą wtedy być raz zdrowe, a raz nie.",
    en: "When no server is healthy, an AWS Application Load Balancer sends traffic **to all of them** (fail open). That is not enough when the database is only slow: servers can then switch between healthy and unhealthy.",
  },
};

const slow = {
  kind: "real",
  head: { pl: "AWS domyślnie sprawdza co 30 sekund", en: "AWS checks every 30 seconds by default" },
  text: {
    pl: "Application Load Balancer uznaje serwer za niezdrowy po **2 nieudanych health checkach z rzędu**. Wykrycie awarii trwa więc **około 30–60 sekund**. W tym czasie w puli trzech serwerów, bez ponowień, błędem kończy się **co trzecie żądanie**. Częstsze health checki skracają ten czas, ale łatwiej wtedy wyłączyć serwer, który tylko na chwilę zwolnił. Powrót trwa dłużej: **5 udanych health checków z rzędu**.",
    en: "An Application Load Balancer marks a server unhealthy after **2 failed checks in a row**. So it needs **about 30 to 60 seconds** to detect a failure. During that time, in a pool of three servers with no retries, **one request in three** fails. More frequent checks make this time shorter, but they can more easily remove a server that was slow for only a moment. Recovery takes longer: **5 passed checks in a row**.",
  },
};

const retry = {
  kind: "model",
  head: { pl: "Nikt nie ponawia nieudanego żądania", en: "Nobody retries a failed request" },
  text: {
    pl: "Żądanie do zepsutego serwera **kończy się błędem**.",
    en: "A request to a broken server **ends in an error**.",
  },
  real: {
    pl: "NGINX domyślnie próbuje **następnego serwera**, ale nie ponawia wysłanego żądania POST.",
    en: "NGINX tries **the next server** by default, but it does not retry a POST request that it has already sent.",
  },
};

const overload = {
  kind: "model",
  head: { pl: "Przeciążony serwer przechodzi health check", en: "An overloaded server passes its checks" },
  text: {
    pl: "Health check sprawdza tu tylko, **czy serwer działa**. Pełna kolejka nie zmienia jego wyniku.",
    en: "Here a health check tests only **whether the server is up**. A full queue does not change its result.",
  },
  real: {
    pl: "Przeciążony serwer może nie odpowiedzieć na czas i **przestać dostawać ruch**. Jego żądania mogą wtedy przeciążyć następne serwery: to cascading failure.",
    en: "An overloaded server can answer too late and **stop getting traffic**. Its requests can then overload the next servers: a cascading failure.",
  },
};

const none = {
  kind: "model",
  head: { pl: "Wszystkie serwery mogą być niezdrowe", en: "All servers can be unhealthy" },
  text: {
    pl: "Gdy nie ma ani jednego zdrowego serwera, **każde żądanie kończy się błędem**. Ten model nie ma fail open (zobacz notatkę kroku 3).",
    en: "When there is no healthy server, **each request ends in an error**. This model has no fail open (see the note of step 3).",
  },
};

const change = {
  kind: "model",
  head: { pl: "Zmiana puli działa od razu", en: "A change of the pool works immediately" },
  text: {
    pl: "Nowy serwer **od razu** dostaje tu ruch, a usunięty **traci żądania** ze swojej kolejki.",
    en: "A new server gets traffic **immediately** here, and a removed one **loses the requests** in its queue.",
  },
  real: {
    pl: "AWS Application Load Balancer czeka, aż nowy serwer przejdzie **jeden health check**. Do usuwanego serwera nie wysyła nowych żądań. Domyślnie daje mu **do 300 sekund** (deregistration delay) na dokończenie żądań w toku. To ważne przy każdym wdrożeniu.",
    en: "An AWS Application Load Balancer waits until a new server passes **one health check**. It sends no new requests to a server that is being removed. By default it gives that server **up to 300 seconds** (the deregistration delay) to finish the requests in flight. This matters at each deployment.",
  },
};

const AWS = "https://docs.aws.amazon.com/elasticloadbalancing/latest";
const BUILDERS = "https://builder.aws.com/content/3Ev53O39izHCtWLzp4XU6t8PC1O/implementing-health-checks";

const links = {
  cascade: {
    title: { pl: "Kolejki i przeciążenie", en: "Queues and overload" },
    source: "Google SRE Book",
    url: "https://sre.google/sre-book/addressing-cascading-failures/",
  },
  zones: {
    title: { pl: "Adresy instancji w DNS", en: "Instance addresses in DNS" },
    source: "AWS",
    url: `${AWS}/userguide/how-elastic-load-balancing-works.html`,
  },
  address: {
    title: { pl: "Druga instancja przejmuje adres", en: "The second instance takes over the address" },
    source: "NGINX",
    url: "https://docs.f5.com/nginx/admin-guide/high-availability/ha-keepalived/",
  },
  grpc: {
    title: { pl: "gRPC i długie połączenia", en: "gRPC and long connections" },
    source: "Kubernetes",
    url: "https://kubernetes.io/blog/2018/11/07/grpc-load-balancing-on-kubernetes-without-tears/",
  },
  backend: {
    title: { pl: "Baza danych za większą pulą", en: "The database behind a larger pool" },
    source: "Google SRE Workbook",
    url: "https://sre.google/workbook/managing-load/",
  },
  forwarded: {
    title: { pl: "Nagłówek X-Forwarded-For", en: "The X-Forwarded-For header" },
    source: "AWS",
    url: `${AWS}/application/x-forwarded-headers.html`,
  },
  trap: {
    title: { pl: "Zepsuty serwer, który ściąga ruch", en: "The broken server that attracts traffic" },
    source: "Amazon Builders' Library",
    url: BUILDERS,
  },
  depth: {
    title: { pl: "Co powinien sprawdzać health check", en: "What a health check should test" },
    source: "Amazon Builders' Library",
    url: BUILDERS,
  },
  passive: {
    title: { pl: "Health checki w NGINX i NGINX Plus", en: "Health checks in NGINX and NGINX Plus" },
    source: "NGINX",
    url: "https://docs.f5.com/nginx/admin-guide/load-balancer/http-health-check/",
  },
  methods: {
    title: { pl: "Algorytmy i sesje", en: "Algorithms and sessions" },
    source: "NGINX",
    url: "https://nginx.org/en/docs/http/load_balancing.html",
  },
  health: {
    title: { pl: "Prawdziwe ustawienia health checków", en: "Real health check settings" },
    source: "AWS",
    url: `${AWS}/application/target-group-health-checks.html`,
  },
  next: {
    title: "proxy_next_upstream",
    source: "NGINX",
    url: "https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_next_upstream",
  },
  removal: {
    title: "Deregistration delay",
    source: "AWS",
    url: `${AWS}/application/edit-target-group-attributes.html`,
  },
};

export const single = { items: [numbers("sends", "serves", "holds", "rejects"), even], links: [links.cascade] };

export const pool = { items: [numbers("sends", "serves"), spare, oneWay, uneven, connections, session, database], links: [links.address, links.zones, links.forwarded, links.methods, links.trap, links.grpc, links.backend] };

export const checks = { items: [numbers("breaks", "checks", "stops", "returns"), retry, slow, passive, shared], links: [links.health, links.next, links.passive, links.depth] };

export const lab = {
  items: [numbers("speeds", "holds", "checks", "stops"), reserve, overload, none, change],
  links: [links.health, links.cascade, links.removal],
};

const APPLE = "Apple Computer, Inc.";
const GOOGLE = "Google Inc.";
const DAY = 24 * 60 * 60 * 1000;
const ANSWERS = 4000;
const FILLS = 30000;
const TAKES = 35000;

const within = (work, ms) => Promise.race([work, new Promise((done) => setTimeout(done, ms))]).catch(() => {});
const comes = (worker, ...states) => new Promise((done) => worker.addEventListener("statechange", () => states.includes(worker.state) && done()));
const reloaded = () => performance.getEntriesByType("navigation")[0]?.type === "reload";

export function offline({ installed }) {
  const { serviceWorker, storage, vendor } = navigator;
  const workers = vendor === APPLE || document.querySelector('meta[name="check"]') ? undefined : serviceWorker;
  const heard = new Set();
  let own = null;
  let asked = Date.now();
  let replaced = false;

  const tell = () => heard.forEach((run) => run());
  const waits = () => replaced || Boolean(own?.waiting && own.active);
  const hear = (worker) => worker?.addEventListener("statechange", tell);

  function hold(registration) {
    if (own) return;
    own = registration;
    hear(own.installing);
    hear(own.waiting);
    own.addEventListener("updatefound", () => hear(own.installing));
    tell();
  }

  async function ask() {
    await own.update();
    asked = Date.now();
  }

  workers?.addEventListener("controllerchange", () => {
    replaced = true;
    tell();
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && own && Date.now() - asked >= DAY) ask().catch(() => {});
  });

  return {
    follow: (run) => heard.add(run),
    waits,
    async start() {
      if (!workers || !(installed() || workers.controller)) return;
      const registration = await workers.register("./worker.js").catch(console.warn);
      if (!registration) return;
      hold(registration);
      if (installed() && vendor === GOOGLE) storage.persist().catch(() => {});
    },
    seeks: (opening) => Boolean(workers?.controller) && !(opening && reloaded()),
    async seek() {
      const registration = await workers.getRegistration();
      if (!registration) return false;
      hold(registration);
      await within(ask(), ANSWERS);
      if (own.installing) await within(comes(own.installing, "installed", "redundant"), FILLS);
      return waits();
    },
    async take() {
      const { waiting } = own ?? {};
      if (!waiting) return true;
      const over = comes(waiting, "activated", "redundant");
      waiting.postMessage("take");
      await within(over, TAKES);
      return waiting.state === "activated";
    },
    load(address) {
      if (address) history.replaceState(null, "", address);
      location.reload();
    },
  };
}

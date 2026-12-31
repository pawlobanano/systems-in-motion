const APPLE = "Apple Computer, Inc.";
const GOOGLE = "Google Inc.";
const HOUR = 60 * 60 * 1000;
const AWAY = 3000;
const ANSWERS = 4000;
const FILLS = 30000;
const TAKES = 35000;

const within = (work, ms) => Promise.race([work, new Promise((done) => setTimeout(done, ms))]).catch(() => {});
const comes = (worker, ...states) => new Promise((done) => worker.addEventListener("statechange", () => states.includes(worker.state) && done()));
const reloaded = () => performance.getEntriesByType("navigation")[0]?.type === "reload";

export function offline({ installed, able, leave }) {
  const { serviceWorker, storage, vendor } = navigator;
  const workers = vendor === APPLE || document.querySelector('meta[name="check"]') ? undefined : serviceWorker;
  const heard = new Set();
  let own = null;
  let asked = Date.now();
  let replaced = false;
  let taking = false;
  let begun = false;
  let timer = 0;

  const waits = () => replaced || Boolean(own?.waiting && own.active);
  const hear = (worker) => worker?.addEventListener("statechange", tell);

  function tell() {
    heard.forEach((run) => run());
    rest();
  }

  function rest() {
    clearTimeout(timer);
    if (document.hidden && waits()) timer = setTimeout(change, AWAY);
  }

  const free = () => document.hidden && able();

  async function change() {
    if (free() && (await take()) && free()) leave();
  }

  function overtakes(worker) {
    worker.addEventListener("statechange", () => (replaced ||= worker.state === "activated"));
  }

  function hold(registration) {
    if (own) return;
    own = registration;
    hear(own.installing);
    hear(own.waiting);
    own.addEventListener("updatefound", () => {
      if (own.active) overtakes(own.installing);
      hear(own.installing);
    });
    tell();
  }

  async function ask() {
    await own.update();
    asked = Date.now();
  }

  async function take() {
    const { waiting } = own ?? {};
    if (!waiting) return true;
    const over = comes(waiting, "activated", "redundant");
    taking = true;
    waiting.postMessage("take");
    await within(over, TAKES);
    taking = false;
    return waiting.state === "activated";
  }

  workers?.addEventListener("controllerchange", () => {
    if (!begun && !taking) return location.reload();
    replaced = true;
    tell();
  });
  document.addEventListener("visibilitychange", () => {
    rest();
    if (!document.hidden && own && Date.now() - asked >= HOUR) ask().catch(() => {});
  });

  return {
    follow: (run) => heard.add(run),
    waits,
    async start() {
      begun = true;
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
    take,
    load(address) {
      history.replaceState(null, "", address);
      location.reload();
    },
  };
}

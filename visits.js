import { address, opened } from "./link.js";
import { find, tell } from "./moments.js";
import { href } from "./place.js";

const SAME = 0.02;

export function visits({ here, run, place, ring, ringAt, look, named }) {
  const { classList } = document.documentElement;
  const spent = new Set();
  let time = null;
  let second = null;
  let own = "";

  function drop() {
    time = null;
    ring("link");
    classList.remove("arrived", "posed");
  }

  function plain() {
    const { values, compare } = look();
    return address(here(), { values, compare });
  }

  const moment = () => address(here(), { at: tell(run.loop(), place()), ...look() });
  const sent = (hash) => ({ title: document.title, text: named(here()), url: new URL(`./${hash}`, location.href).href });

  const tidy = () => history.replaceState(history.state, "", href(here()));

  function part() {
    second = null;
    if (time === null) return false;
    drop();
    spent.add(own);
    return location.hash === own;
  }

  function leave() {
    if (part()) tidy();
  }

  addEventListener("popstate", () => {
    if (history.state && spent.has(location.hash)) tidy();
  });

  return {
    leave,
    part,
    on: () => time !== null,
    read() {
      second = null;
      drop();
      return opened(location.hash, here());
    },
    open({ at }) {
      const reel = run.loop();
      const found = reel && at ? find(reel, at, true) : null;
      if (!found) {
        tidy();
        return false;
      }
      spent.delete(location.hash);
      time = found.t;
      own = location.hash;
      run.seek(time);
      ring("link", found.event.id ?? ringAt(found.t));
      classList.add("arrived", "posed");
      return true;
    },
    wants: (id) => (second = id),
    compare(begin) {
      const id = second;
      second = null;
      if (id) begin(id, time !== null);
    },
    moved: () => classList.remove("posed"),
    draw(now) {
      if (time !== null && (!now.stands || Math.abs(now.time - time) > SAME)) leave();
    },
    plain,
    moment,
    link: () => sent(moment()),
    page: () => sent(plain()),
  };
}

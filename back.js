const open = [];
const depth = () => globalThis.history?.state?.layers ?? 0;
let going = false;
let next = null;

function level() {
  if (going) return;
  if (depth() > open.length) {
    going = true;
    history.back();
  } else {
    if (depth() < open.length && !history.state) history.replaceState({ layers: 0 }, "");
    while (depth() < open.length) history.pushState({ layers: depth() + 1 }, "");
  }
}

export function travel(to) {
  if (going) return (next = to);
  if (!depth()) return (location.hash = to);
  history.replaceState(null, "", to);
  level();
  dispatchEvent(new Event("hashchange"));
}

export function layer(close) {
  if (!globalThis.history) return () => {};
  open.push(close);
  level();
  return () => {
    const at = open.indexOf(close);
    if (at < 0) return;
    open.splice(at, 1);
    level();
  };
}

export function layered(open, close) {
  let leave = null;
  return () => {
    if (open() === Boolean(leave)) return;
    if (!leave) {
      leave = layer(() => {
        leave = null;
        close();
      });
      return;
    }
    const done = leave;
    leave = null;
    done();
  };
}

export function watch() {
  if (depth()) history.replaceState(null, "");
  addEventListener("pagehide", () => (going = true));
  addEventListener("pageshow", ({ persisted }) => {
    if (!persisted) return;
    going = false;
    level();
  });
  addEventListener("popstate", () => {
    if (!going) while (open.length > depth()) open.pop()();
    going = false;
    level();
    const to = next;
    next = null;
    if (to) travel(to);
  });
}

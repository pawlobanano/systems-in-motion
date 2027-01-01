const SLACK = 8;

export function latch(home, now = home) {
  let mark = null;
  return (next, at) => {
    if (next === now || (mark !== null && Math.abs(at - mark) < SLACK)) return "";
    [now, mark] = [next, at];
    return next === home ? "back" : "line";
  };
}

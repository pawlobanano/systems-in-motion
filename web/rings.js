const INTENT = 80;
const ORDER = ["pin", "over", "brief", "held", "link", "thing"];

export function rings(mark) {
  const by = {};
  let now = null;
  const first = () => ORDER.find((name) => by[name]);
  const put = (part, id = null) => {
    by[part] = id;
    const next = by[first()] ?? null;
    if (next !== now) mark((now = next));
  };
  return Object.assign(put, { again: () => mark(now), wins: (part) => first() === part });
}

export function point(node, id, ring) {
  let timer = 0;
  node.onpointerenter = ({ pointerType }) => {
    if (pointerType === "mouse") timer = setTimeout(() => ring("over", id), INTENT);
  };
  node.onpointerleave = () => {
    clearTimeout(timer);
    ring("over");
  };
}

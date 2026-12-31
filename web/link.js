import { second } from "./pair.js";
import { fresh, href } from "./place.js";

const encode = (value) => encodeURIComponent(value).replaceAll("%2C", ",").replaceAll("%2B", "+");

function decode(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return "";
  }
}

const used = ({ controls }, values) => controls.filter(({ id, of, on = id }) => !of || values[of] === on);

export function address(place, { values, compare, at, view, turn }) {
  const set = place.lab ? used(place.lesson.lab, values).map(({ id }) => [id, values[id]]) : [];
  const parts = [...set, ["compare", compare], ["at", at], ["view", view === "iso" && "45"], ["turn", turn?.join()]];
  const query = parts.filter(([, value]) => value).map(([name, value]) => `${name}=${encode(value)}`);
  return [href(place), ...(query.length ? [query.join("&")] : [])].join("?");
}

function chosen({ options, min, max }, value) {
  if (options) return options.find(({ id }) => id === value)?.id;
  const count = Number(value);
  return value && Number.isInteger(count) && count >= min && count <= max ? count : undefined;
}

export function opened(hash, { lab, lesson }) {
  const [, query] = hash.split("?");
  if (!query) return null;
  const given = Object.fromEntries(query.split("&").map((part) => part.split("=").map(decode)));
  const set = lab ? lesson.lab.controls.map((control) => [control.id, chosen(control, given[control.id])]).filter(([, value]) => value !== undefined) : [];
  const values = lab ? { ...fresh(lesson.lab), ...Object.fromEntries(set) } : {};
  const turn = given.turn?.split(",").map(Number) ?? [];
  return {
    values,
    compare: lab ? second(lesson.lab, values, given.compare) : undefined,
    at: given.at,
    view: given.view === "45" ? "iso" : given.at ? "front" : undefined,
    turn: turn.length === 2 && turn.every(Number.isFinite) ? turn : null,
  };
}

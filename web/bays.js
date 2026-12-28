import { at } from "./agenda.js";

export function bays({ places, plan }) {
  const taken = Array(places).fill(null);
  const line = [];
  let turn = 0;

  function admit(t) {
    for (let place = taken.indexOf(null); place >= 0 && line.length; place = taken.indexOf(null)) {
      const query = line.shift();
      taken[place] = query;
      Object.assign(query, { place, enter: t, waited: at(t - query.at), ends: at(t + query.time) });
      plan(query.ends, 0, (now) => {
        taken[place] = null;
        query.done(now);
        admit(now);
      });
    }
  }

  return (query, t) =>
    plan(t, 1, (now) => {
      Object.assign(query, { at: now, turn: turn++ });
      line.push(query);
      admit(now);
    });
}

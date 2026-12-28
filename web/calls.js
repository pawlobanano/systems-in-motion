import { within } from "./agenda.js";
import { poseAt } from "./moment.js";
import { outage } from "./outage.js";
import { Replay } from "./replay.js";

const COUNTS = {
  real: ({ gets, got }) => (gets === "real" ? got : undefined),
  backup: ({ gets, got }) => (gets === "backup" ? got : undefined),
  waited: ({ late }) => late,
  failedTrials: ({ trial, good, ended }) => (trial && !good ? ended : undefined),
  needless: ({ needless, refused }) => (needless ? refused : undefined),
};
const HARM = ["waited", "failedTrials", "needless"];
const TURNS = ["opens", "again", "closes", "trial"];

export const settings = ({ entities, calls }) => ({
  ...calls,
  copies: entities.filter(({ kind }) => kind === "desk").map(({ id }) => id),
  breaker: entities.some(({ kind }) => kind === "breaker"),
});

function fills({ requests, model }, copy) {
  const own = requests.filter((request) => request.copy === copy);
  const taken = (t) => own.filter(({ enter, leave }) => within(t, enter, leave)).length;
  return own.map(({ enter }) => enter).find((t) => {
    if (taken(t) < model.places) return false;
    const free = Math.min(...own.filter(({ enter, leave }) => within(t, enter, leave)).map(({ leave }) => leave));
    return own.some(({ at, waited }) => within(at, t, free) && waited > 0);
  });
}

export class Calls extends Replay {
  constructor(scene, hooks) {
    super(scene, scene.calls, outage(settings(scene)), hooks);
    this.harm = [...HARM, ...(scene.calls.harm ?? [])];
  }

  empty(pose) {
    return { ...pose, things: [], dots: [], copies: pose.copies.map((copy) => ({ ...copy, places: copy.places.map(() => null) })) };
  }

  pose() {
    const pose = poseAt(this.run, this.now().t);
    return { ...pose, copies: pose.copies.map((copy) => ({ ...copy, guard: this.guard(copy.id) })) };
  }

  guard(copy) {
    return this.scene.entities.find((entity) => entity.of === copy)?.id;
  }

  found() {
    const { requests, turns, silent, slow, copies } = this.run;
    return [
      { t: silent[0], kind: "silent", id: "carrier" },
      { t: silent[1], kind: "answers", id: "carrier" },
      { t: slow[0], kind: "slows", id: "carrier" },
      { t: slow[1], kind: "quick", id: "carrier" },
      ...copies.map((id) => ({ t: fills(this.run, id), kind: "full", id })),
      ...turns.filter(({ why }) => TURNS.includes(why)).map(({ t, why, copy }) => ({ t, kind: why, id: this.guard(copy) })),
      ...requests.flatMap(({ copy: id, late, refused, needless, full, ended, good, trial, got, gets }) => [
        { t: late, kind: "late", id },
        { t: refused, kind: full ? "limited" : needless ? "needless" : "refused", id: full ? id : this.guard(id) },
        { t: good === false && !trial ? ended : undefined, kind: "timeout", id },
        { t: gets === "real" && !trial ? got : undefined, kind: "real", id },
        { t: gets === "backup" && this.harm.includes("backup") ? got : undefined, kind: "backup", id },
      ]),
    ];
  }

  moments(name) {
    return this.run.requests.map(COUNTS[name]);
  }

  read(id) {
    const { kind, of } = this.shapes[id];
    const { silent, slow, copies, things } = this.pose();
    if (kind === "clients") return { real: this.count("real"), backup: this.count("backup") };
    if (kind === "carrier") return { state: [silent ? "silent" : slow ? "slow" : "answers"], hanging: this.hanging() };
    if (kind === "breaker") return this.guards(copies.find((copy) => copy.id === of));
    const { places } = copies.find((copy) => copy.id === id);
    return { taken: `${places.filter(Boolean).length}/${places.length}`, outside: things.filter(({ copy, leg }) => copy === id && leg === "outside").length };
  }

  hanging() {
    const { t } = this.now();
    return this.run.requests.filter(({ called, ended }) => within(t, called, ended)).length;
  }

  guards({ says, state, row, was, clock }) {
    const shown = says === state ? row : was;
    return { contact: says, failed: `${shown.filter((good) => !good).length}/${shown.length}`, left: says === "open" && clock !== null ? `${Math.ceil(clock * this.run.model.pause)} s` : "–" };
  }

  wire(id) {
    const { from } = this.scene.links.find((link) => link.id === id);
    const { kind, of } = this.shapes[from];
    return kind === "breaker" && this.pose().copies.find((copy) => copy.id === of).lift > 0 ? "rest" : "live";
  }
}

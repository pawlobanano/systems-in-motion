import { at, within } from "./agenda.js";
import { GOOD, barrier } from "./barrier.js";
import { poseAt, present } from "./barrier-moment.js";
import { Replay } from "./replay.js";

const VERSIONS = ["en", "pl"];

export const settings = ({ entities, barrier }) => ({ ...barrier, places: entities.find(({ kind }) => kind === "db").bays });

const lists = ({ queries }) => queries.filter(({ kind }) => kind === "list");
const orders = ({ queries }) => queries.filter(({ kind }) => kind === "order");
const cheated = ({ requests, shelf }) => requests.filter(({ stops, found, looked, key, round }) => stops !== undefined && found === false && shelf.some((one) => one.round === round && one.full && one.key !== key && within(one.t, stops, looked)));

const COUNTS = {
  reached: ({ requests }) => requests.map(({ app }) => app),
  asked: (run) => lists(run).map(({ asked }) => asked),
  halted: ({ requests }) => requests.map(({ stops }) => stops),
  vain: (run) => cheated(run).map(({ looked }) => looked),
  delayed: ({ queries }) => queries.map(({ late }) => late),
  knocks: ({ requests }) => requests.flatMap(({ tries }) => tries),
  empty: ({ requests }) => requests.filter(({ how }) => how && !GOOD.has(how)).map(({ got }) => got),
};

const kinds = (moments, kind, id) => [...new Set(moments)].map((t) => ({ t, kind, id }));

function told(run) {
  const { shelf, messages, arms, requests, length } = run;
  const asked = lists(run);
  const crowds = asked.filter((one) => asked.some((other) => other !== one && other.at === one.at && other.key === one.key));
  return [
    ...kinds(shelf.filter(({ full }) => full).map(({ t }) => t), "stored", "app"),
    ...kinds(shelf.filter(({ full }) => !full).map(({ t }) => t), "removed", "app"),
    ...kinds(messages.map(({ sent }) => sent), "told", "app"),
    ...kinds(requests.map(({ sent }) => sent), "called", "pages"),
    ...kinds(arms.filter(({ down }) => down).map(({ t }) => t), "lowered", "guard"),
    ...kinds(arms.filter(({ down }) => !down).map(({ t }) => t), "raised", "guard"),
    ...kinds(arms.filter(({ rests }) => rests < length).map(({ rests }) => rests), "ready", "guard"),
    ...kinds(requests.filter(({ by, stops, found }) => by === "rests" && stops === undefined && found === false).map(({ passes }) => passes), "unstopped", "guard"),
    ...kinds(requests.filter(({ by, stops }) => by === "chosen" && stops !== undefined).map(({ passes }) => passes), "chosen", "guard"),
    ...kinds(requests.flatMap(({ refused }) => refused), "turned", "guard"),
    ...kinds(crowds.map((one) => one.at), "crowd", "db"),
    ...kinds(asked.filter((one) => !crowds.includes(one)).map((one) => one.at), "asked", "db"),
    ...kinds(orders(run).filter(({ waited }) => !waited).map((one) => one.at), "passes", "db"),
    ...kinds(orders(run).filter(({ late }) => late).map(({ late }) => late), "delayed", "db"),
  ];
}

export class Barriers extends Replay {
  constructor(scene, hooks) {
    super(scene, scene.barrier, barrier(settings(scene)), hooks);
    this.harm = ["delayed", "vain", "empty"];
  }

  reach(time) {
    const { half } = this.run;
    if (this.time < half && time >= half) this.hooks.cut(() => this.seek(half));
    else this.time = time;
    return this.time;
  }

  empty(pose) {
    if (this.data.changes?.[0] < 0) return pose;
    return { ...pose, things: [], message: null, patience: null, places: pose.places.map(() => null) };
  }

  pose() {
    return poseAt(this.run, this.now().t);
  }

  found() {
    const { half, length } = this.run;
    if (!half) return told(this.run);
    const [first, second] = [0, half].map((t) => told({ ...present(this.run, t), length }));
    return [...first.filter(({ t }) => t < half), { t: half, kind: "half" }, ...second];
  }

  since(t) {
    return Math.max(super.since(t), ...this.run.changes.filter((moment) => moment <= t));
  }

  moments(name) {
    return COUNTS[name](this.run);
  }

  total(name) {
    return name === "final" ? this.final() : super.total(name);
  }

  final() {
    const { t, opens } = this.now();
    const good = this.run.requests.filter(({ how }) => GOOD.has(how));
    const end = Math.max(...good.map(({ got }) => got));
    return { name: "final", unit: "s", warn: false, value: opens || t >= end ? at(Math.max(...good.map(({ got, sent }) => got - sent))) : null };
  }

  read(id) {
    const { kind } = this.shapes[id];
    const { shelf, places, things, arms, counts, split } = this.pose();
    const standing = (leg) => things.filter((thing) => thing.leg === leg).length;
    if (kind === "pages") return { unserved: this.unserved() };
    if (kind === "db") return { taken: `${places.filter(Boolean).length}/${places.length}`, before: standing("row") };
    if (kind === "app") return { kept: this.kept(shelf) };
    return { arm: this.arm(arms, split), stopped: standing("stand"), rests: this.rests(), passed: counts.map(({ passed, most }) => `${passed}/${most}`).join(", ") };
  }

  kept(shelf) {
    const names = shelf.filter(({ state }) => state === "fresh").map(({ name }) => name);
    return names.length ? names : ["none"];
  }

  arm(arms, split) {
    const says = arms.map((k) => (k > 0.5 ? "up" : "down"));
    if (says[0] === says[1]) return [says[0]];
    return split ? says.map((word, i) => `${VERSIONS[i]}-${word}`).toReversed() : says;
  }

  rests() {
    const { t } = this.now();
    const { rests } = this.run.arms.findLast((arm) => arm.t <= t) ?? {};
    return rests > t ? `${Math.ceil(rests - t)} s` : "–";
  }

  unserved() {
    const { t } = this.now();
    return present(this.run, t).requests.filter(({ sent, got }) => within(t, sent, got)).length;
  }

  wire() {
    return "rest";
  }
}

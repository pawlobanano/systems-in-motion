const LOOK = 0.6;
const FADE = 0.55;

export function faults({ entities, links, story }) {
  const { length, still, breaks, looks = [], waits, half } = story;
  const orders = story.orders.map((order, place) => ({ place, slide: length - order.at, deliveries: [], ...order }));
  const found = [];
  const rule = (holds, what) => holds || found.push(what);
  const rises = (list) => list.every((time, i) => i === 0 || time > list[i - 1]);
  const given = (list) => list.filter((time) => time !== undefined);
  const breaksOf = (id) => [breaks[id] ?? []].flat(2).flatMap((from, i, times) => (i % 2 ? [] : [[from, times[i + 1]]]));
  const down = (id, time) => breaksOf(id).find(([from, to]) => time >= from && time < to);
  const linked = (from, to) => rule(links.some((link) => link.from === from && link.to === to), `no link ${from} to ${to}`);
  rule(still < length, "still < length");
  rule(half === undefined || orders.some(({ at }) => at === half), "a half with no order at its start");
  for (const [id, times] of Object.entries(breaks)) {
    rule(entities.some((e) => e.id === id), `no shape ${id}`);
    rule(rises([0, ...times.flat(), length]), `break of ${id}`);
  }
  for (const { at, leave, dock, commit, gone: taken, missing, slide: own, sends, deliveries, ack, records = [] } of orders) {
    const works = (id, ...times) => given(times).forEach((time) => rule(!down(id, at + time), `${id} works while it is broken`));
    const breaksHeld = (id, { lost, gone }) => lost === undefined || rule(down(id, at + lost)?.[1] === at + gone, `${id} loses a thing while it runs`);
    rule(rises(given([leave, dock, commit ?? taken])), "order of the write");
    rule(commit === undefined || taken === undefined, "a saved row goes");
    rule(taken === undefined || down("service", at + taken), "the rows go while the service runs");
    works("service", 0, leave);
    linked("service", "db");
    for (const send of sends) {
      const { take, send: out, land, out: leaves, door, aside, lost, gone } = send;
      const owner = take === undefined ? "service" : "relay";
      rule(rises(given([take, out, land, leaves, door, aside, lost, gone])), "order of a send");
      rule(take === undefined || take > commit, "a send before the commit");
      works(owner, take, out);
      breaksHeld(owner, send);
      if (take !== undefined) linked("db", "relay");
      linked(owner, "broker");
      linked("broker", "warehouse");
    }
    for (const mark of records) {
      rule(rises(given([mark.show, mark.land, mark.lost, mark.gone])), "order of a record");
      rule(sends.some(({ land }) => land === mark.show), "a record without its send");
      works("relay", mark.show);
      breaksHeld("relay", mark);
      linked("db", "relay");
    }
    const writes = deliveries.map(({ parcel, number }) => given([parcel, number]));
    if (deliveries.length) {
      rule(sends.length === 1 && sends[0].out === undefined, "a kept message with a way of its own");
      rule(rises([sends[0].land, ...deliveries.flatMap(({ out, door, enter, aside }) => given([out, door, enter, aside]))]), "order of a delivery");
      rule(deliveries.every(({ out }) => !(out >= ack?.land)), "a delivery after the ack");
      rule(!ack || ack.send < ack.land, "order of the ack");
      if (ack) works("warehouse", ack.send);
      rule(!ack || given([...writes.flat().map(({ commit: time }) => time), ...deliveries.map(({ aside }) => aside)]).every((time) => time < ack.send), "an ack before the work is done");
    }
    deliveries.forEach(({ out, door, enter, aside, parcel }, i) => {
      rule(!down("warehouse", at + out), "the broker sends to a broken warehouse");
      works("warehouse", door, enter, aside);
      const known = deliveries.some(({ number }) => number?.commit < door);
      rule(aside === undefined || known, "an unknown message goes aside");
      rule(!parcel || !known, "a known message gives a parcel");
      for (const write of writes[i]) {
        const { open, commit: saved, gone } = write;
        works("warehouse", open, saved);
        rule(open >= (write === parcel ? (enter ?? door) : door), "a write before the message");
        rule((saved === undefined) !== (gone === undefined) && open < (saved ?? gone), "order of a write");
        rule(gone === undefined || down("warehouse", at + gone), "a write goes while the warehouse runs");
        rule(!breaksOf("warehouse").some(([from]) => from > at + open && from < at + saved), "a commit after a crash");
      }
    });
    const all = [commit, taken, missing, ...[...sends, ...deliveries, ...writes.flat(), ...records, ack ?? {}].flatMap(Object.values).filter(Number.isFinite)];
    rule(given(all).every((time) => time <= own) && at + own <= length, "a moment after the end");
    const packed = sends.some(({ door }) => door !== undefined) || deliveries.some(({ parcel }) => parcel?.commit !== undefined);
    rule(missing === undefined || commit !== undefined, "a red place with no order");
    rule(missing === undefined || !packed, "a red place beside a parcel");
    rule(commit === undefined || packed || missing !== undefined, "a saved order with no parcel and no red place");
    if (!sends.length && commit !== undefined) rule(looks.some((start) => at + commit <= start && Math.abs(start + LOOK - at - missing) < 1e-9), "no look passes the skipped row");
  }
  orders.forEach(({ at, slide: own, place }, i) => {
    const next = orders.slice(i + 1).find((order) => order.place === place);
    rule(!next || next.at >= at + own + FADE, "two orders in one place");
  });
  const halves = orders.filter(({ deliveries }) => deliveries.length).map(({ at, leave, dock, commit, sends, records, deliveries: [one, two] }) => {
    const crash = breaksOf("warehouse").find(([from]) => from >= at)?.map((time) => +(time - at).toFixed(3));
    return JSON.stringify([leave, dock, commit, sends, records, one.out, one.door, one.parcel, crash, two?.out, two?.door]);
  });
  rule(new Set(halves).size < 2, "two halves with other times");
  const saved = (time) => orders.filter(({ at, commit, slide: own }) => at + commit <= time && time < at + own);
  const open = (time) => orders.filter(({ at, dock, commit }) => at + dock <= time && time < at + commit);
  const line = (time) => Math.max(0, ...saved(time).filter(({ at, sends }) => sends.some(({ land }) => at + land <= time)).map(({ place }) => place + 1));
  const takes = orders.flatMap(({ at, place, sends }) => sends.filter(({ take }) => take !== undefined).map(({ take }) => ({ time: at + take, place })));
  if (!looks.length) return found;
  rule(entities.some(({ asks }) => asks), "looks with no plate");
  rule(rises([0, ...looks, length]), "order of the looks");
  rule(takes.every(({ time, place }) => place >= line(time)), "a take above the line");
  rule(takes.every(({ time }) => time >= looks[0]), "a take outside a look");
  looks.forEach((start, i) => {
    const own = takes.filter(({ time }) => time >= start && time < (looks[i + 1] ?? length));
    const older = start >= waits ? open(start) : [];
    const end = Math.max(...older.map(({ at, commit }) => at + commit));
    if (older.length) {
      rule(own.every(({ time }) => time >= end), "a take in a wait");
      rule(own.every(({ time }) => time < end), "a take outside a look");
      return;
    }
    const ready = saved(start).filter(({ place }) => place >= line(start));
    rule(ready.length || !own.length, "a take in a look that finds nothing");
    rule(ready.every(({ place }) => own.some((take) => take.place === place)), "a look leaves a saved row");
    rule(own.every(({ time }) => time < start + 2 * LOOK), "a take outside a look");
  });
  return found;
}

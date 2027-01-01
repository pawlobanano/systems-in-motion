import breaker from "./circuit-breaker-notes.js";
import { notes as guard } from "./guard-notes.js";
import * as balancing from "./load-balancing-notes.js";
import herd from "./thundering-herd-notes.js";
import * as outbox from "./transactional-outbox-notes.js";

export const notes = {
  "load-balancing": balancing,
  "circuit-breaker": breaker,
  "thundering-herd": herd,
  guard,
  "transactional-outbox": outbox,
};

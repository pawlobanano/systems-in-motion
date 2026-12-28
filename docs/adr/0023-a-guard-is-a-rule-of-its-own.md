# A guard is a rule of its own, and shares the places of the database with the herd

"A guard in front of the application" shows the same wave as "The thundering herd problem", but the row stands one place earlier. Its moments follow from settings, so the scene is computed as the calls and the herd are (ADR 0020). `web/barrier.js` is a third pure function, and `Barriers` (`web/barriers.js`) a third player that extends `Replay`.

The guard is not a setting of the herd, because four names of the herd mean something else here:

- The ledge holds requests that get the answer of the first one. A guard gives no answer: the stopped requests go on and ask the cache themselves.
- `rule` belongs to the cache. Here the group of the guard and the key of the cache are two settings, and one step is about the difference between them.
- A list of the herd ends by its own time. Here a change removes it.
- The bar of the herd is the life of a list. Here it is the rest of the guard.

Both rules need the places of a database and the line in front of them, so that part is `web/bays.js`. Both poses need the leg of a thing and its place in the row, so that part is `web/legs.js`. These are real seams, because two rules use them. `web/outage.js` keeps its own places: there a request holds its place after the answer.

- `Replay` asks `since(t)` from which moment a total counts. The default is the present half. `Barriers` also starts at the last change of the list, so the second wave of a story has its own numbers.
- With `halves` each half is a run of its own. So a query of the first half cannot fill the cache of the second one.
- The shapes never move. The rail of the pages has the places of the cards at the guard, so step 1 has the same ways with no guard, and the empty floor there is the room of step 2.
- In code the shape is a `barrier`, because `guard` is a name of the breaker in `web/calls-ways.js`. The reader sees "strażnik".

## Considered options

- The herd learns a guard: rejected. It shares about 15 lines and gives a second meaning to each of the four names.
- One engine of stations, with each lesson as a list of stops and rules: rejected. It writes the engine of the herd again, and its interface is nearly as large as what it hides. A third lesson with the same stations would change this.

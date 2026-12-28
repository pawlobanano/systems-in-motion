# A thing of the scene moves the time

In a pause of "Transactional outbox" the reader pulls a message, an order or a parcel along its own route, and the time follows. The tape, the totals and all other shapes follow too, because they come from the same number (ADR 0020, ADR 0022). The route is a thin line through the system. A message that goes twice has two lines, 1 and 2.

- `web/things.js` tells where each thing is at a time. It draws the pose of the story on a recorder and not in the scene, so the routes come from the same code as the pictures. A lesson writes no route.
- `web/trips.js` cuts these places into trips. A trip has legs, where the thing moves, and waits, where it stands. A jump to another place starts a new trip.
- `web/follow.js` is the maths of a finger on a trip. It knows no element and no clock.
- `web/onscreen.js` keeps the table of one scene and picks the things that a reader can hold.
- `web/route.js` draws the line. `web/nook.js` finds a free place for the hint.
- `web/hold.js` draws the rings and turns a finger, a mouse or a key into calls of `web/seek.js`.

The rules:

- On a leg the thing is under the finger. Over the first 90 px it comes from the place of the grip to the middle.
- A thing that waits stands. The pull fills the ring with the wait, 22 to 60 px for the whole of it, and then the thing leaves with the finger in 0.12 s. No time goes on while the finger rests.
- Two ways can lie near each other. At a wait the time keeps its direction until the finger is 8 px nearer to the other way.
- A finger holds one trip. The end of a trip that has a next one goes 0.3 s on, so the reader sees the thing start again, and the ring goes there. For the second delivery the reader releases and takes the new envelope.
- A release rolls the time on from the speed of the finger, at most 4 seconds of the story in a second. The roll only slows down. It ends on the picture of an event when one is near its natural end, or at an end of the story. The tape has no roll, because it shows the whole story and a thing shows only its own way (ADR 0022).
- The ring lies under the names of the shapes, as the route does, and its zone above them takes the press.
- The ring stands in a pause on the thing that moves or that moved last. At most three things take a press, and they are at least 40 px apart. A zone is 50 px or more, and 26 px wider on each side for a finger.
- One pause has one ring. A card, a name, a pressed line and a link come first (`web/rings.js`), and the ring of the thing with its route waits. Its zone still takes a press, and a pull lets the line go.
- One finger pulls. A second finger on the scene ends the pull, and the two fingers zoom the scene. A finger that lands on the thing after another one goes to the scene too.
- A push of the text does not start while a hand holds the thing. During a push there is no ring.
- A thin thread joins the thing and the finger when they are far apart: at a wait, or when the thing starts again at another place.
- The route stays after the release, under the names of the shapes. A tap on the thing again, a tap on the scene, Escape and play take it away.
- The hint, for example "Grab the envelope and pull", names what stands in the ring at that moment. One message is a row, then an envelope, then a parcel (`form` in `web/things.js`). It is one of the queue in `web/tips.js`. It comes one second after the ring and does not wait for the pause between two hints, because it follows from the pause that the reader made. It covers no name when another place is free, and else as little of the shapes as it can. It goes after 6 seconds.
- Each ring is a slider for the keys: arrows, Page Up, Page Down, Home and End. `E` makes the pause and gives the first ring the focus.

## Considered options

- Time that goes on while the finger rests in a wait: rejected. It starts by mistake while the finger rests.
- One line over all trips of a thing: rejected. The finger then jumps from the end of one trip to the start of the next one.
- The requests of "Circuit breaker" too: left out. The envelope is the subject of the outbox lesson, and one lesson with this gesture keeps the code small.
- A zone that also waits while a line holds the ring: rejected. The reader then sees an envelope that does not take the finger.

## Consequences

- ADR 0022 rejects a ring on the envelope as the only control, because the lost envelope never moves. Here the lost envelope has a ring with a wait and no line, and its order has its own route to the database.
- A press on the thing does not turn the scene and does not open the card of the shape under it.
- The opening shows the same story, and there the tape alone moves the time (ADR 0026).
- The other lessons have no such things.

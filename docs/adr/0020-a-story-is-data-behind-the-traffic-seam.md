# A story is data, and it stands behind one seam with the traffic

A scene runs in one of two ways. `Traffic` (`web/traffic.js`) runs on rates: requests arrive, wait and fail, and the reader can change the rate in the lab. `Story` (`web/story.js`) plays fixed moments: a commit, a crash and a parcel come at the same time in each play. A lesson about the order of events needs the second way, because the reader must see the same failure again and compare it with the text. A story plays one time and stops at its end (ADR 0032).

The two classes have one interface, and `diorama.traffic` holds one of them for one run of a scene:

- `tick(run)`, `totals()`, `legend()`, `read(id)` and `wire(id)`. The strip, the legend, the cards, the labels and the wires use only these.
- One line in `web/diorama.js` picks the class and its drawer: a scene with a `story` gets `Story`. No other line asks for the kind.
- A step change, a lab reset and a choice in a lab with a story make a new object, and so does a replay of a scene with rates. So the classes have no reset code that can forget a value.
- `seek`, `events`, `now` and `number` belong to `Story` alone. They serve the tape (ADR 0022). `diorama.loop()` asks if the run has `seek`, and gives `null` when it has not.
- `toggle` and `adopt` belong to `Traffic` alone. `adopt` takes a changed scene and its rate, and the run goes on. A story cannot go on in another story: its time would stand in other moments, and its totals would mix two results. So `diorama.adopts()` asks if the run has `adopt`, and `lab.js` starts a new run when it has not.

The moments are data in the lesson file. `Story` computes everything from one number, the time of the run: the pose, the totals, the card facts, the broken shapes and the resting wires. No event adds to a counter, so a long frame, a sleep or a pause cannot lose one, and the scene and the strip cannot disagree.

A relay that remembers a number adds two times to the data: when it looks (`looks`), and from when it waits for an open row (`waits`). The number on its plate, the place of its line, the rows that it waits for and the end of each wait follow from the times of the orders. So the plate, the line and the envelopes cannot disagree.

A consumer that saves its work and sends an ack adds the deliveries of each order to the data, with two writes each: the parcel and the number. The data gives the commit time of each write. So no field says "one transaction": two equal commit times say it, and the list, the totals and the clamp follow.

A crash before a commit takes the open rows of an order. The order then has `gone` in place of `commit`, as an open write of a consumer has. No total needs a rule for it, because each total counts a moment that the order does not have.

A third class, `Calls` (`web/calls.js`), serves a scene in which requests wait for a supplier. Its data holds only the arrivals and the settings, because the times of a timeout, of an opening and of a free place follow from them, and a list of times by hand can break a rule of the breaker. `web/outage.js` computes all moments before the first frame. `Story` and `Calls` share the time of a story, `web/reel.js`, and each has its own drawer. The totals count one play, so two steps are compared by the totals at their ends.

A fourth class, `Herds` (`web/herds.js`), serves a scene in which many requests ask one database. `web/herd.js` computes its moments. `Herds` and `Calls` have one parent, `Replay` (`web/replay.js`), for the parts that are equal: the pose of a frame, the totals, the legend and the events. A herd is not a setting of `Calls`. A list on a shelf and a wait outside the places have no name there, and price, status and breaker have no meaning in a herd, so each name would have two meanings. ADR 0023 adds `Barriers`, a third child of `Replay`.

The pose says what is true at a time, with ages in seconds and shares from 0 to 1. It holds no place, colour or curve: `web/look.js` draws it. So Node can test each moment with no three.js.

## Considered options

- The times in the drawing code: rejected. A test then needs a browser, and the totals need a second list of the same times.
- A list of events that starts motions and adds to counters: rejected. Two events in one long frame come in a wrong order or get lost, and a still picture needs a run from zero to its moment.

## Consequences

- The totals have no list of times of their own. `COUNTS` in `web/story.js` says which moments of an order each total counts.
- `Story` keeps one more value than the time: whether the scene opened paused and the reader has not played it or moved its time yet. Only then it shows the still picture. The time alone cannot tell this, because it is also 0 while the shapes rise.
- The time starts when the shapes stand and their furniture is in place. So no envelope stands beside a shelf that still comes.
- A scene with rates can have a still picture too. `Diorama` then runs the model from zero to the second in `still`, in small steps and before the first frame. So the picture comes from the same rules as the motion, and play starts the scene from zero.
- `pause.js` keeps the pause of the reader (`paused`) apart from the pause of a still picture or of a step to an event (`held`). A step that opens as a still picture does not change the choice of the reader for the next step.
- A wire takes its state after the packets land, so it turns red in the frame in which the load balancer marks the server as unhealthy.
- `web/look.js` makes one hidden thing of each kind and compiles the scene before the first pose. Without this, the GPU builds the programs of the clamp, the sparks and the pieces in the middle of the motion, and a phone can stop for a moment at the crash. `World` compiles again when a lost WebGL context comes back.
- A model shows the final picture of a break from `setState("down")` alone, because a scene can open in the middle of one.

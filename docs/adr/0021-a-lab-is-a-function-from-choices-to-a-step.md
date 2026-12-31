# A lab is a function from the choices of the reader to a step

A lab stands in its lesson file as data and one function. `lab.controls` lists the controls of the bar. `lab.step(values)` takes the present value of each control and returns an object with the fields of a step: title, text, note, the sentence of the still picture, and the scene. So the text panel, the note, the cards and the scene take a step. Only the parts around the step ask if it is a lab: the place name, the chain, the copy button and the sources in the text, the open note, and the room of the legend. No module asks for a lesson.

- `whereabouts.js` keeps one set of values for each lab. They stay over a change of the step, the lesson, the language and the theme, until the page loads again. They are not in the saved settings. A link names those of its lab ([ADR 0025](0025-a-link-opens-a-moment.md)), and the change to a new version carries all of them over ([ADR 0036](0036-an-installed-course-keeps-a-snapshot.md)).
- `web/dock.js` draws each kind of control: a slider, a stepper or segments. A control with `of` belongs to one option of another control. It shows only while that option is on, and it keeps its value while it is hidden. The chosen option of the first control has the colour of the lesson, and the chosen option of a control with `of` has a calm frame, so the eye reads the first choice first.
- A press counts only while the address still names the lab on the screen. The address changes a moment before the page does, and a value of one lab breaks the next one.
- The address of a lab is `#/<id>/lab`. `#/lab` still opens the first lesson that has a lab, so an old link works.

## A change of a value

The run of the scene says what happens. `Traffic` can go on with a changed scene, so a new rate or a new server changes the running traffic. A story cannot (ADR 0020), so a choice starts its story from zero, with new totals. One rule holds for each press, also for a press on the chosen option. In a pause the new story opens as its still picture, so the reader compares the results without a wait. A choice leaves the camera in its place, with a zoom of the reader: on a narrow phone the frame depends on the width of a label, and a wider word on it would move the scene. Replay and reset frame the scene again.

## The lab of the load balancer

- Two algorithms and one slow server show when round robin fails and what helps. At the start traffic, round robin fills the queue of the slow server, and least connections does not.
- Least connections counts the requests that the load balancer has sent to a server and that the server has not finished. So a request on its way counts too. Equal servers get their turn.
- A slow server serves 1 request per second in place of 3, and it passes its health checks. It has a dark clock on its corner. It keeps its colours, because it works. The amber glow means only a full queue, and the dark body means only a broken server.
- The reader slows a server and gives it its speed back. A break and a repair do not change the speed. A server that the stepper adds again is not slow.
- With a mouse one click breaks a server, so the second action needs `Shift`, and the hover card says it. A card with two buttons for the mouse would add a step to the main action.
- The label of a slow server does not say it in words. With five servers the wider labels cover one another.
- A failed health check ends in a red ring and the red diamond. The cross means a failed request.

## The lab of the outbox

- The reader changes one thing, the setting, and in the test "Service" also whether the commit comes before the crash. The crash, the late commit and the repeat come at equal times in all settings of a test, and the camera stays in its place. So a difference in the scene comes from the choice.
- A crash before the commit harms only "Send first", and a crash after it harms only "Commit first". The outbox keeps both rows or none. The test starts with the crash after the commit, because the first setting then fails.
- The still picture of a crash that leaves nothing shows the open rows just before they go, because an empty scene explains nothing.
- The choice of the crash stands beside the setting in the same row. A second row on the phone would take its height from the scene in all tests, or move the camera. The name of the tested shape has a line in the accent colour, because the green rings under other shapes look like a choice.
- The controls allow 144 sets of values, but only 12 different scenes, because a hidden setting changes nothing.
- The moments of each setting are written by hand, as in the steps. The truth table in `test/lab.test.mjs` comes from a second model that has rules and no times. A generator of the moments would use the same rules as that model, and then the test would prove nothing.
- On a phone the setting stands below the test, because it belongs to the test above it. So replay, pause and reset are in the upper row. In the lab of "Load balancing" they are in the lower row, beside the algorithm, and the slider and the stepper are in the row above. So the bar has two rows in every lab, as long as the names of the tests are short. `test/lab.test.mjs` holds their length. Replay and pause stand at the right end of their row, as in a lesson, so the thumb finds pause at the same place in both. Reset stands at the left end, away from them.
- Two settings of one test have names with the same line breaks and buttons of the same width, so the eye compares only the words.

## The lab of the breaker

- A setting is a change of the settings that `web/outage.js` takes, and that module computes the moments. So the truth table in `test/lab.test.mjs` is written by hand, and a second model that shares no code with it (`test/outage-rival.mjs`) gives the same results.
- The first two settings have no breaker. The reader sees the same silence with a longer and a shorter timeout before the breaker comes in.
- All settings of a test have the same requests and the same carrier. The three tests with a silence have one list of requests, and the test of the slow carrier has its own. The threshold test also loses one reply before the silence, because a low threshold does harm only then.
- "Threshold" and "Wait" are two tests of one shape. So a test has `shape`, and a click on the breaker chooses the first of them.
- The lab has four harms: a status that waited, a failed trial, a needless refusal, and in the test of the slow carrier a backup rate. The strip of each test shows two of them. They are different costs, so the lab gives no sum and no order of the settings.
- The test of the pause compares 2 s with 12 s. A short pause asks a silent supplier again, and a long one refuses a healthy supplier. So neither setting wins, and the test has its own text about the harms.
- The test "Slow" has a slow carrier and no silence. Each slow answer comes before a timeout of 5 s, so the breaker stays closed and the statuses wait. A timeout of 3 s and a limit of one call protect the places, and both cost real prices. So no setting wins.
- The limit has its own sign, a white socket between the places and the breaker with one dot. It is not a part of the breaker, and its refusal does not change the row of results. The tape shows the slow time as a grey line with no red, because slow answers are not a failure.
- The slab of the service keeps the empty bay of the breaker, so the frame of a scene with no breaker has room for it.

## The lab of the herd

- A setting is a change of the settings that `web/herd.js` takes, and that module computes the moments. The truth table in `test/lab.test.mjs` is written by hand, and a second model that shares no code with it (`test/herd-rival.mjs`) gives the same results.
- All settings of a test have the same arrivals. The first setting of each test is the design that fails.
- The test "Hang" has states that no step has. A query that hangs keeps an empty podium and gets a clock, and the label of the database says it in words, as the label of the silent carrier does. A query that the database stops goes back, and the timeout cross stands over its empty place. The empty cache and a waiter who gives up need no sign: the dashed outline and the way of the card show them.
- The first order of "Hang" comes while the second query runs. An order that comes a moment earlier does not wait, and one more query would look free.
- A clock and = can stand on one query, so the clock has the left corner and = the right one.
- The number of bays is a part of the shape of the database, and the model takes the places from it. Two bays go down and four small ones come up in the same drum, so the camera stays.
- The answer of a waiter who gave up does not go into the cache, as in nginx. A shop that stores it has the new list earlier.

## The lab of the barrier

- A setting is a change of the settings that `web/barrier.js` takes. The truth table is in `test/barriers.test.mjs`. The number of queries of each setting was measured with Anicetus v3.0.0, and a second model that shares no code with it (`test/barrier-rival.mjs`) gives the same seconds.
- Each test has a harm in red and a price with a number, so no setting looks free. "Failure" has two faults, each with the default of its server and with the answer of the lesson. Both answers send two queries, and only the time of the last list tells them apart.
- Each setting has its own still picture, because the moment that tells the settings apart comes at another time in each.

## Considered options

- A limit at the entry as a setting of the herd: rejected. A refusal costs nothing in this model, so the limit would look better than it is.
- The size of the row of results as a setting, in place of the threshold: rejected. A row of 10 needs cells of about 9 px on a phone, and the harm is the same, too early or too late.
- A break by hand in the outbox lab, as in "Load balancing": rejected. The result depends on the moment of the crash, and the reader would have to hit it and then wait.
- A kind of lab in the data, or a condition on the lesson: rejected. The run knows already if it can go on.
- The change at the end of the story: rejected. A press would have no answer for up to 27 seconds.
- The values in the address: rejected. They would be a second truth beside the bar. Only a link to a moment has them (ADR 0025), and the page takes them out of the address at the first change.

## Consequences

- The rules in the tests hold for a new option at once, because they read the combinations from the controls. The truth table and the counts are written by hand and need a new line.
- The legend keeps the room for the keys of all tests (`views` in `web/place.js`), so the bar and the camera do not move when the test changes. On a phone the legend of one test can then have an empty row above it.
- `test/app.test.mjs` runs `web/app.js` in Node with the small page of `test/page.mjs`. It covers the choices, the pause, the reset and the clicks on shapes. It knows no layout.

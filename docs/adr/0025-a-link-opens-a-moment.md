# A link opens a moment

A line of "Watch for" names something that the reader can see for a second. So the line leads there: a press takes the story to that moment, and the shape of the line gets the ring. A link does the same for another person: its address opens the same second, with the same settings and the same view.

An address lives in chats and notes for years, and nobody can repair it there. So its form is a promise.

```
#/circuit-breaker/2?at=breaker-opens
#/transactional-outbox/1?at=lost-2+0.4&view=45&turn=-35,12
#/transactional-outbox/lab?test=service&service=send&crash=before&at=stray-1
#/circuit-breaker/lab?test=places&places=long&compare=long-breaker&at=service-late.4+0.2
```

| Part | Meaning |
|---|---|
| the place | The step or the lab, as in an address with no moment. |
| the settings of the lab | The `id` of each control that counts in the present test, with the `id` of its option. A control that the address does not name has its start value. |
| `compare` | The second setting of a comparison ([ADR 0028](0028-two-settings-share-one-second.md)): the `id` of another option of the present test. The settings of the lab name the first one. Absent means no comparison. |
| `at` | The name of an event, and the seconds after it. |
| `view` | `45`. Absent means 0°. |
| `turn` | The turn of the camera from the start view, in whole degrees: to the side, then up. |

The rules:

- The name of an event is the `id` of its shape or its number from 1, and its kind: `breaker-opens`, `lost-2`. The second event with one name in a story ends in `.2`. The names come from the events, so a lesson writes no list of them.
- An event with no seconds means its picture, the time at which a step over the events stops. With seconds, the time stays before the next event, and after the last event it can be the end of the story.
- A lesson can get other times, and an old address still opens the same thing, because it names an event and not a second of the story.
- When a story has lost one of its equal events, the address opens the last of that name. When no event of that name is left, the address opens its step as an address with no moment does.
- An installed course can be older than the address. Before it says that the address is not in the course, it looks for a new version ([ADR 0036](0036-an-installed-course-keeps-a-snapshot.md)).
- An unknown setting, an unknown part and a damaged value do nothing. The same is true for a second setting that is unknown, that is equal to the first one, or that stands in a test with no pair.
- `test/moments.test.mjs` holds the public names of all lessons. A new name goes into the list. A name does not leave it. `test/link.test.mjs` holds the names of the parts.
- The comparison of an address opens when the engine is in, in a pause at the moment of `at`, with the rod where the button puts it. Until then the text and the totals show the first setting alone. A page with no WebGL stays like that. A press on play, on a setting or on a step before the engine is in calls the comparison off.
- When no moment stands in such an address, or its event is gone, the comparison opens as with the button.
- The address in the bar goes back to the plain one when the time, a setting or the view changes, when play starts, or when the comparison closes. So the bar never names a moment that is not on the screen.
- An open layer, for example a menu or the comparison, copies the address into an entry of its own. When the visit ends while a layer is open, the entry under it keeps the old address. The page makes that entry plain when it comes back to it. The state `{ layers: 0 }` marks such an entry, so the same address opens again when the reader enters it as a new one.
- The place that the page remembers has no moment. An address with a moment wins over the remembered place, and its view is not saved.
- The language is not in the address. The person who opens it gets the saved language, or the first language of the browser that the course has. The pages of text are the exception: `/circuit-breaker/` and `/circuit-breaker/pl/` are addresses of their own, and [ADR 0037](0037-a-lesson-has-a-page-of-text.md) gives the reason. They are the same promise.
- No hint comes over a moment that a link opened. The button "Start view" waits too, until the reader moves the camera or the time.

`web/moments.js` gives the names and finds them, `web/link.js` writes and reads the address, and `web/visits.js` opens it and cleans the bar. `web/leads.js` joins the lines and the named shapes with the scene.

## The lines and the ring

- A lesson gives the moments of its lines in `watch.when`. Without a moment a line is plain text.
- The press puts the story in a pause. A second press on the held line plays on. A line of a lab that names a setting chooses that setting too. A screen reader hears the event and that the line is held.
- The line whose moment is on gets brighter, also while the story runs. The small bar at its end shows where in the story its moment is.
- The first mention of a shape in the paragraphs is a button. It shows the ring at that shape for 3 seconds and does not move the time.
- One ring, one owner. The order is: the open facts card, the shape under the mouse, the pressed name, the held line, the link. So two rings never stand in one scene.
- The text panel dims the scene and slows it while a mouse reads a paragraph. Over a line and over a named shape it does neither, because the reader then looks at the scene.
- A line under a model note, or at the full height of the phone panel, brings the panel to half first, so the scene is in view. In the low layout the page scrolls to the scene.

## Considered options

- Seconds of the story in the address: rejected. Each new time in a lesson then moves all old links to another picture.
- The number of the event: rejected. One new event moves all links after it.
- A short code from a server: rejected. The site is static files (ADR 0001).
- The language in the address: rejected. It then speaks for a reader whose browser already says it.
- An address that follows the tape: rejected. Each move then writes to the history of the browser, and Safari stops a page that does it often.

## Consequences

- "Load balancing" runs on rates and has no events, so it has no lines that lead and no link to a moment. The chain beside its title sends the step or the lab ([ADR 0038](0038-the-chain-sends-what-is-on-the-screen.md)).
- When the browser refuses to copy, the address stands selected in a field over the line above the tape.

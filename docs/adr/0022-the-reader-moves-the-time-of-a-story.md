# The reader moves the time of a story

A story shows a failure in a second, and the reader must see where each envelope is just before it and just after it. So a pause in a scene with a story or with calls opens a drawer above the bottom bar, with a tape of the time. The end of a story opens it too (ADR 0032). The tape shows the whole story from its left edge to its right edge, with one part for each event. A handle stands on it at the present time. The reader pulls the handle, presses a place, moves it with two fingers on a trackpad, or steps over the events with two buttons or with `,` and `.`. One more button changes the speed of the story: 1×, 0.5×, 1.5× or 2×.

`Story` computes everything from one number (ADR 0020), so a move sets that number. The totals, the cards, the wires and the pose follow, also on the way back.

- `web/events.js` picks the events from the moments of the story. A lesson writes no names and no list of events.
- `web/ruler.js` turns a time into a place on the tape, from 0 to 1, and back. It knows no element and no clock. `seek.js` puts it into the loop, so all modules use one scale.
- `web/seek.js` holds the goal, the glide or the roll to it and the state after it. It knows no element of the page.
- `web/tape.js` draws the parts, the lines and the handle. It reads no finger.
- `web/sweep.js` is the one reader of a finger and a mouse on the tape. It calls `grip`, `slide`, `tap`, `back` and `drop`. It knows where the tape lies and not how it looks.
- `web/swipe.js` reads the wheel events of two fingers and is the maths of their move. It knows no element and no clock.
- `web/roll.js` is the maths of the finger speed and the roll. A thing of the scene uses it (ADR 0029).
- `web/count.js` shows the number and the name of an event, and holds the place of the link (ADR 0025).
- `web/drawer.js` connects these modules with the buttons. They know no story.
- `web/buzz.js` holds the vibration words (ADR 0030).

## The tape

- The length of a second follows from the length of the story. Each story fills the tape, so the reader sees its start, its end and all its events at once, and no room stays empty.
- A part is as wide as its time, and it takes at least 4% of the tape. An event can last 0.3 seconds in a story of 21.5 seconds. True to time such a part is 4 px wide on a phone, and a red event of that size gets lost. The other parts share the rest by their time. In a narrow part a pull is finer, exactly where two events are near.
- `LEAST` in `ruler.js` is the one number between "true to time" and "equal parts". A comparison can have more events than fit with 4%. There the smallest part gets narrower.
- Of two events at one time only the second one has a part. The time never stands on the first one.
- The left edge of a part is the time of its event. The gap of 2 px comes off its right edge. So the handle at an event stands exactly on an edge.
- A part behind the handle is dark, a part before it is pale, the present one has the full colour of the text, and an event that does harm is red. At the end of the story all parts are behind.
- In a glide the parts follow the handle and not its goal. In a fast move of two fingers the present part is the one that the name tells, so the two always agree.
- A dot under a part marks an event that does harm, so the sign does not depend on the colour.
- A red line under the parts shows how long a shape is down or the supplier is silent. A grey line shows how long the supplier is slow.
- The handle is a bar of 4 × 28 px in the colour of the text, with 2 px of the panel colour around it. A round handle covers two or three near events on a phone.
- The tape is 16 px high at rest and takes a press over 52 px. The last 6 px of them lie in the empty edge of the bottom bar.
- With forced colours the parts and the handle take the text colour of the system palette, because the theme of the page can be the opposite of it. The red stays red.
- The track of the opening starts at the second where its story starts (ADR 0026), so it is full too.

## A finger and a mouse

- A press beside the handle has the time under the finger in the same frame. The scene arrives in about 0.17 seconds.
- A press within 16 px of the handle, or 6 px with a mouse, moves nothing. The handle keeps its distance from the finger. A pull starts after 10 px, or 3 px with a mouse, and then the handle goes px for px.
- To the right is forward. Only the horizontal place counts, also outside the tape.
- The handle stops at both ends, also while the finger goes on. The way back starts at the same place, because a place on the tape always means the same time. The end of the tape is in sight, so the reader does not take the stop for a jam.
- The release leaves the time exactly there. No roll and no magnet: a handle that goes on alone or sticks at an edge breaks "px for px".
- A short press with no move goes on to the picture of its event. This is also the way to a part beside the handle. A press of more than 0.4 seconds is no tap.
- A swipe up or down gives the old place back: less than 0.3 seconds, and more up or down than to the side. The release decides it. A pull never waits for this and never stops for it, because a thumb moves in an arc. A mouse makes no swipe.
- A gesture that the browser stops gives the old place back too. When the press stops a glide, the old place is the goal of that glide. Else it is the place at the press. So a second stop, or a second swipe up, on the way back gives the first place back too.
- Under a finger the parts grow: the present one to 36 px, so that its top stands above the finger, and each next one less. The growth depends on the distance from the handle as a part of the tape and not on a number of parts. So the wave has one form for 5 and for 17 events. Only the picture grows, so no edge moves under the finger.
- A mouse covers nothing. The part under it grows to 22 px, and the present one to 26 px while the button is down.
- A mouse over a part shows the name and the number of its event before the press, in a paler colour. The scene stands and no frame is drawn.
- A finger that rests on the tape only holds it, for any time. Nothing moves and no frame is drawn.
- One finger at a time has the time in its hand. A second finger does nothing.
- A press with Ctrl moves nothing, because it opens the menu on a Mac, and the page can then lose the release.
- A press on the tape while the story runs stops the story. This happens while the handle goes back at play again and while the drawer closes (ADR 0032).
- Play, a new step, a replay and a choice in a lab take the time out of the hand. The old finger then does nothing until its next press. A step or a key in a pull wins until the finger moves again.

## Two fingers, the wheel, the buttons and the keys

- Two fingers to the side on a trackpad move the handle, over the whole drawer. The handle goes to the side where the fingers go under natural scrolling, which is the default on a Mac. A page cannot read that setting.
- A slow move is nearly 1:1. A fast move is damped, and its top speed is 0.7 lengths of the tape a second. macOS sends a usual swipe as 1,400 px and more, and the tape is shorter than that on each screen. So at 1:1 one swipe goes over the whole tape.
- The inertia comes from the system. When it gets slow, the handle goes on to the picture of the event that is near its end, in the direction of the move. A slow move with no inertia stays where the fingers leave it.
- Old inertia moves nothing after a press, a step or play. Two fingers after a step go on from the handle. They do nothing while a finger is on the tape. Two fingers up or down move nothing, and a pinch stays with the browser.
- Chrome says which wheel events are inertia (`WheelEvent.momentum`). For a browser with no such flag, `web/swipe.js` takes sizes that only fall for inertia.
- One notch of a mouse wheel is one event. In Safari a notch moves nothing. WebKit gives `wheelDelta` as 3 times the delta for a mouse and for a trackpad, so the page cannot tell them apart, and a wrong guess breaks the trackpad.
- The two buttons at the ends of the tape are the equal way to an event that is too narrow for a finger. A step stands, because a running story leaves the event at once. The button to an end is pale while the time stands there, and the tape takes its presses. So a finger beside the end still gets the handle.
- One hidden slider is the control for the keys and for a screen reader. The arrow keys belong to it only while it has the focus. A click gives no focus, so the arrows still change the step.

## The line above the tape

- It holds the number, the name, the link and the speed. A finger on the tape does not cover it.
- The speed button has the same distance to the top and to the right edge of the panel, and its corner follows the corner of the panel. On a phone its right edge stands over the edge of the button for the next event.
- The name is the name of the goal, so a long glide shows no names between. In a pull and in a roll it is the name of the event at the handle. In a fast move it changes at most three times a second, but a red event comes at once.
- The number, for example 12/17, stands before the name in a place of a fixed width, so the name does not move when the number changes.
- A name that does not fit leaves out its shape, because the scene shows it. A drawer of 365 px or less sets the name a little tighter. In a scene with one setting each name is then whole from a width of 350 px. A comparison writes the side before the name, so there each name is whole from 359 px. In a narrower drawer the longest names lose their last word, for example "again" on a phone of 320 px. The slider still says the whole name.
- The link stands directly after the name, because it copies that moment. In a glide it copies the goal, as the name does. A drawer of 460 px or more shows its words, "Link to this moment". A narrower one shows the sign alone, because the name needs the room.
- The place of the link depends on the length of the name. So the link is out of sight while a hand or a glide of two fingers has the time, while the handle goes back to the start at play again, or while a mouse is over the tape. It stays while it has the focus.
- The number, the name and the parts are hidden from a screen reader, because the slider says them. The link is not.
- The zone of the line ends where the zone of the tape begins, so no press falls between them or on both.

## The drawer

- A pause opens the drawer and play closes it. The end of the story opens it, and at play again it stays until the handle is back at the start. ADR 0032 holds the rules of the end.
- While the story runs the drawer is closed, and the scene and the text lose no room. One exception is the raised legend of the wide layout, in the consequences. The ring around the pause button shows the place in the story.
- The drawer covers no part of the scene, and the camera does not move for it. On the phone it covers the end of the text panel. At peek the panel of a lesson then goes up by 34 px over the hint line, and the legend goes up by 10 px to make room for it. So the key point has room on all sides. The panel of a lab goes up by 24 px, so its title and its lead stay whole. A lab with a tape is 8 px higher at peek, so its title stands under the grip and not over it. Only the panel and the legend move: `--peek` and `--sheet` also move the scene, and the camera with it.
- In the low layout the drawer has its room above the bar from the start, in each scene with a tape. So no button moves when the drawer opens, and a second press at one place is a press on the same button.
- There is no drawer at full height of the text panel, also in the card form, where the scene stays in sight. There is none while the model note covers the scene or the text panel, because the note then lies over the place of the drawer.
- A still picture is a preview. Play from it starts the story from zero. After a move by the reader, play goes on from the chosen time. When a gesture gives the old place back, the still picture is a preview again.
- The speed stays for the next steps and is not saved. When it is not 1×, the pause button shows it, so the reader sees why the story is slow or fast. The first press gives 0.5×, because the slow speed shows two near events apart.
- 2× is there because a story with many events is long: the longest one has 17 events and takes 27 seconds at 1×, and 18 seconds at 1.5×.
- With reduced motion the parts have their new height at once. A tap, a step, a press beside the handle and the way back after a stop by the browser are cuts, because the page makes that motion. A pull and two fingers are smooth, because the reader moves the handle by hand. WCAG allows it in Understanding 2.3.3: "The user controls the essential scrolling movement so it is allowed."
- "Load balancing" has no drawer and no empty place for one. Its traffic runs on rates, so it has no end and no way back.
- A new reader does not know that a pause opens the tape. So one time, after the first red event of a running story, the drawer rises for four seconds with one sentence, the cue. On a phone with a low text panel the sentence stands in the hint line and the pause button lights up, so the main sentence stays free. A story with no red event does not use up the cue, and a story behind the model note does not either. The end of a story opens the tape with no act of the reader, so it does not teach the pause, and the cue stays. In a story that ends during the cue the sentence leaves at once and the full drawer takes its place.

## Considered options

- A line of the whole story, always open at the top of the bar: rejected. It takes 24 px from the scene also while the story runs.
- Small pictures of the events, a dial, a list of the events in words: rejected. Each of them needs a drawer of 112 px or more and hides the text that the reader compares.
- A ring on the envelope as the only control: rejected. The envelope that gets lost never moves. ADR 0029 adds the ring beside the tape.
- A tape with a fixed length of a second, which slides under a needle, and a row of equal tiles below it: rejected. The two show one time on two scales. A short story leaves most of such a tape empty, and a long one hides its ends, so it needs a roll and a stretch to feel right.
- Parts that are true to time with no smallest width: rejected. The narrowest one is 4 px wide on a phone, and its red gets lost.
- Equal parts: rejected. They hide how far two events are apart in time.
- A pull that sticks at the edge of a part: rejected. The handle then leaves the finger.
- A line in place of the parts, as in a film player: rejected. Here the parts carry the meaning: red, behind, short.
- The buttons for the events in a row of their own: rejected. The tape gets 48 px more, and the drawer needs one more row.
- A sign of its event on each part: rejected. Most parts are narrower than a sign, and the many colours take the eye from the scene.
- One button for each speed: rejected. Three buttons take the room of the name.
- A tap that jumps to the nearest event: rejected. A tap just before the crash then shows the crash.

## Consequences

- On a phone with a width of 412 px the narrowest part is 13 px wide. A finger shows its event at once and corrects it before the release, and the two buttons reach it too.
- The tape has a `click` listener that does nothing. Without it Safari and Chrome find nothing to click under the finger and give the tap also to a button up to 14 px away.
- The tape cancels each `touchstart`. Without it Safari opens its loupe over the name when a second press comes quickly after a tap and stays down.
- `seek.tick()` runs before the scene in each frame. Else a move with reduced motion draws one frame with the old picture.
- The digits of the totals do not turn while a hand, a glide or a roll moves the time. At play again they turn one time, to the values of the start.
- At 2× a crash goes by fast. The tape and 0.5× show it in detail.
- A screen reader hears the name of the event and its number, for example "12 z 17", on a focus and on a move. It hears nothing while the story runs or in a fast roll.
- The legend goes up with the drawer on the phone in a lesson, and in the wide layout when it stands above the bar. `web/room.js` counts it at its high place from the start, so the camera stays and no name lies under the legend. In the wide layout the scene then has about 90 px less room beside the legend, also while the story runs.
- In the wide layout the area of the scene ends above the drawer from the start, so the lowest name is never under it. A scene with no drawer keeps its room. The large scene has the full window: there the bars and the drawer lie over the scene, and they step back.

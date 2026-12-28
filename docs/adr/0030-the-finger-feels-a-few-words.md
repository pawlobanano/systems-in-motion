# The finger feels a few words

On a phone a finger covers the thing that it moves, and a release can do two different things. So the phone answers a finger with a short vibration at the few moments that carry news. There is no sound.

A web page controls one value, the length of a pulse. On a phone motor a shorter pulse is a weaker pulse. So three lengths are the whole scale: soft 6 ms, clear 12 ms, strong 20 ms. A word is one pulse and never a pattern, because Chrome plays the parts of a pattern with a page timer, and a busy frame makes a gap longer.

`web/buzz.js` owns the lengths, the gaps, the switch and the rules. A gesture calls `buzz(word, event)` and knows nothing else.

| Word | The moment | Length | Shortest gap | Speaks |
|---|---|---|---|---|
| line | A push of the text, the text panel or the lesson sheet passes the point where a still release chooses another place | 12 ms | 120 ms | yes |
| end | The handle comes to an end of the tape | 12 ms | 300 ms | yes |
| open | A press and hold opens the scene menu | 20 ms | 300 ms | yes |
| break | The reader breaks a server | 20 ms | 400 ms | yes |
| back | The finger goes back over the line | 6 ms | 120 ms | no |
| tick | A tile of the lesson sheet, a part of the tape or an option of the scene menu passes under the finger | 6 ms | 80 ms | no |
| arrive | The thing that the reader pulls reaches a station of its route | 12 ms | 120 ms | no |

The rules:

- Four words speak: the list `SPOKEN` in `web/buzz.js`. Each of them is news and comes rarely. The other three name their moments, and the list alone decides that they are silent.
- Only a finger speaks. `buzz` reads the event of the gesture and is silent for a mouse, a pen, a key and a call with no event. So a fall in the story, a retry, a caption or a thing that rolls on after the release cannot vibrate.
- A word inside its gap is dropped. There is no queue, so nothing comes after the finger has stopped.
- A new pulse cuts the one before it. So for 120 ms after a pulse a weaker word is dropped, and a stronger one may cut it.
- `web/latch.js` gives the way back over a line 8 px of slack, so a finger that trembles on the line feels it once.
- Each push has its own line. When a second quick push lands the first page at once, the finger that still holds feels the line of the next page.
- The vibration is never the only sign. The page always shows the same fact.
- The row "Vibration" in the bar menu turns it off, and the page remembers it. It is on at first. When the reader turns it on, one clear pulse is the proof. The row shows only when the browser has `navigator.vibrate` and the pointer is coarse.
- Reduced motion changes nothing here, also not for ticks. That wish is about things that move on the screen, and a pulse moves nothing there. A reader who takes the motion away has fewer signs left, so a pulse is worth more to them. A reader who wants no vibration has the switch.

## Considered options

- Sounds: rejected. They get old fast and disturb the reading.
- A pulse for each tap on a button: rejected. The button already answers, and a tap is the most frequent act.
- A word for the middle of the glass rod: left out. The rod does not rest there, and a middle with no meaning gets no pulse.
- A word when a page or the panel lands: rejected. The finger is gone by then.
- A choice of strength: rejected. The phone has one.
- The hidden switch control that gives a tap on an iPhone: rejected. Safari allows it for a real tap on that control only.

## Consequences

- Chrome lets a page vibrate only after the first finished tap or drag. So the first drag on a fresh page is silent.
- Chrome on Android needs no secure context for this, so a page over plain http vibrates too. The phone is silent in the Silent mode, in Battery Saver and with its touch feedback off, and the page cannot know this.
- iPhone and desktop have no vibration, and there the row is not in the menu.
- Firefox on Android has the function and no effect. The row shows there, and nothing vibrates.
- The bar menu exists below 640 px. A wider touch screen that vibrates has no row for it.

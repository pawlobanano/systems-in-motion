# Systems in Motion

An interactive system design course. The reader steps through live isometric models of systems and reads why each production pattern works.

## Language

**Overlay**:
A panel that opens over the scene for a short time and closes again: the tap card, the model note, the bar menu, the hover card, the scene menu, the lesson menu, the sources, the install card, the news card or a card with keys or gestures.
_Avoid_: layer, popup, modal

**Model note**:
The text under the "Simplified model" chip. It says what the scene simplifies, in groups of facts, and ends with links. Each fact has one of four kinds: in this model, sign in the scene, in a real system, risk. A group has the icon of its kind and a rail beside its facts.
_Avoid_: disclaimer, info box

**Corner icon**:
The form of the "Simplified model" chip in the top left corner of the scene. The chip takes it in the phone layout with the totals strip hidden, while the text panel is above peek. A press opens the same model note.
_Avoid_: small chip, info button

**Close rule**:
The rule that says which open overlays close when the reader does something, for example a step change, the panel at full height or a new overlay. Only one of the tap card, the model note and the bar menu is over the scene at a time.
_Avoid_: close path, close matrix

**Overlay stack**:
The module that holds the close rules for each open and each event, the refusals and the Escape order as one table. Each overlay keeps its own direct closes, for example its close button or its hash change rule. The module keeps no open state: it asks each overlay.
_Avoid_: overlay manager, layer stack

**Refusal**:
The rule that stops an overlay from opening while another one is on screen, for example the lesson menu while the sources or the tour are open.
_Avoid_: open guard

**Scene restart**:
The lab reset and a choice in a lab with a story start the scene again from zero. The panel height and every overlay but the tap card stay as the reader left them. The text changes only when its words change.
_Avoid_: reload, re-render

**Pause**:
Stops the traffic and every motion of the scene: the client bob, the ring of the load balancer and the blink of a server. A change by the reader still shows, and the frame loop stops when the change ends. A pause by the reader lasts over a step change, and it opens the drawer also over a raised text panel. The pause that a still picture, a move of the time or the end of a story brings ends with its step.
_Avoid_: freeze

**Story**:
The traffic of a scene that plays fixed moments one time, for example a commit, a crash and a parcel, and stops at its end (ADR 0032). The moments are data in the lesson, or the model computes them from the data.
_Avoid_: animation, script, loop

**End**:
The last second of a story. The scene stands there with the result and the totals of the whole story, until the reader plays it again, moves the time or opens another step. The main button says "Replay", the circle comes over the scene, and the live region says one time that the scene is over. The end opens the drawer. On a phone with a raised text panel it does so only when the reader has moved the time there. The first page and the last page stop before the end of their story.
_Avoid_: finish, stop, loop point

**Circle**:
The round button "Play again" in the middle of the scene. It comes one second after a play has reached the end, with a gentle blur of the scene behind it. Both stay while a hand turns or zooms the scene. A short press beside the circle takes them away, and the picture is sharp again (ADR 0032).
_Avoid_: overlay, play button, badge

**Play again**:
The act of the main button and of the circle at the end of a story, and of the replay button, the R key and the scene menu at each second. The handle of the time glides back while the last picture melts into the first one, and then the story runs. In "Load balancing" it starts the scene again from zero.
_Avoid_: rewind, restart

**Calls**:
The traffic of a scene in which requests hold places while a service waits for a supplier. The lesson gives the arrivals and the settings, and the model computes the other moments.
_Avoid_: simulation

**Herd**:
The traffic of a scene in which many requests ask one database at the same moment. The lesson gives the arrivals and the settings, and the model computes the other moments.
_Avoid_: crowd, stampede

**Copy**:
One running instance of a service, with its own places and its own breaker. The scene shows it as one slab.
_Avoid_: replica, node

**Place**:
What a request holds in a service or in a database until it has its answer: a thread, a connection or memory. In a scene with a herd or with a barrier, a place of the database is a bay in its top.
_Avoid_: slot, worker

**Hang**:
A query that holds its place and gives no answer in its normal time. In a scene with a herd or with a barrier its podium stays empty, it has the clock sign, and the label of the database says it.
_Avoid_: freeze, block

**Breaker**:
The code in a service that each call to the supplier goes through. It is `closed`, `open` or `half-open`, in English in both languages. The scene shows it as a contact in the line to the supplier.
_Avoid_: fuse, switch

**Trial**:
The one real call that an open breaker lets through after its wait time ("przerwa" in Polish). A good trial closes the breaker, and a failed one starts a new wait time.
_Avoid_: probe, test call

**Failed trial**:
A trial that gets no answer. Its buyer waits for the whole timeout, and a short wait time makes more of them.
_Avoid_: bad probe

**Needless refusal**:
A refusal by a breaker while the supplier works.
_Avoid_: false alarm

**Limit**:
The highest number of calls that one copy may have at the same time, also called a bulkhead. It stands before the breaker. A price request over it makes no call and gets the backup rate at once, and the breaker does not count this refusal. The sign is the socket: it holds a dot while no call runs.
_Avoid_: pool, throttle

**Backup rate**:
The fixed price of the shop, which the service gives when the supplier gives none.
_Avoid_: fallback price, default price

**Ladder**:
The layout of a scene with copies. Each copy is a rung. The buyers and the supplier stand behind the last rung or beside the rungs, where the scene is larger. Requests and calls run in two lanes at the sides.
_Avoid_: grid, stack

**Triangle**:
The layout of a scene with a cache. The database stands in the middle in front, the buyers behind it at the left and the cache behind it at the right. The flat triangle has the three nearly in one row, for a low scene.
_Avoid_: circle, star

**Ledge**:
The shelf in front of the cache where requests stand while they wait for an answer that another request brings.
_Avoid_: queue, buffer

**Bench**:
The row in front of the database where requests wait for a free place. The head of the row is at the left.
_Avoid_: queue, line

**Old list**:
A list that the cache serves after its time on purpose. It is grey and dull, stands in a cache with no light and keeps its time.
_Avoid_: expired list, stale entry

**Wait**:
The time before an app asks again after a restart. Its bar runs under the card of the app, and the track keeps its first length.
_Avoid_: timeout, delay

**Guard**:
A program in front of an application that lets one request of a group pass and makes the others wait. It has no answer itself. The reader sees "strażnik".
_Avoid_: proxy, gate, breaker

**Barrier**:
What the guard moves: two striped arms that lie on the top edges of the stopped cards, or stand up at the two posts. Also the traffic of a scene that has a guard. It is up or down.
_Avoid_: open barrier, closed barrier, gate

**Group**:
The requests that the guard takes as the same, by their fingerprint. It is a setting of the guard, and the key is a setting of the cache. The plate in front of the barrier names the group.
_Avoid_: class, bucket

**Threshold**:
How many requests of a group pass with no check before the guard acts. The counter on the post shows it.
_Avoid_: limit, quota

**Chosen request**:
The one request that passes and brings the barrier down behind it. When it fails with no answer, the next one is chosen.
_Avoid_: leader, winner

**Cooldown**:
The time after a wave in which the guard stops nobody. In this time the barrier is up and the floor in front of it is dark.
_Avoid_: pause, break

**Rest bar**:
The bar in the front of the kerb that runs out while the cooldown lasts. It has no clock, because the clock is the sign of a hang.
_Avoid_: timer, countdown

**Column**:
The layout of a scene with an application. The pages stand in front, the guard behind them and the application at the end, with the database beside it. The lanes of the six cards run through all of them.
_Avoid_: line, pipeline

**Wave on the floor**:
The still pattern on the lit floor in front of the barrier. It is decoration and no sign of the story, so the legend does not name it and the note says so.
_Avoid_: ripple, water

**Lab**:
The part of a lesson where the reader changes values in the bar and sees what follows in the scene. Each lesson can have one.
_Avoid_: sandbox, playground, experiment

**Choice**:
The option that is on in each control of a lab with a story. It is a test and one setting of the tested shape. Each choice has its own run, still picture and first line of text. The name of the tested shape has a line in the colour of the lesson.
_Avoid_: variant, scenario, mode

**Segments**:
The control of a lab that shows all its options side by side in one frame, with the chosen one in the colour of the lesson. It is not the segment of the scene menu.
_Avoid_: tabs, radio buttons, toggle

**Thing**:
A message, an order or a parcel that the reader can pull in a pause (ADR 0029). A ring marks the thing that moves at that time or that moved last.
_Avoid_: object, item, handle

**Route**:
The line that a thing takes through the scene, from its start to its last place. The part behind the thing has the colour of the lesson. Two numbers mark the two passes of a message that goes twice.
_Avoid_: path, track, rail

**Trip**:
One pass of a thing along its route. It has legs, where the thing moves, and waits, where the thing stands and the ring fills with the pull.
_Avoid_: run, journey

**Comparison**:
Two settings of one test at the same second, one on each side of the rod, with their totals side by side. The button "Compare" opens and closes it in a lab whose test names a pair (ADR 0028).
_Avoid_: split view, A/B test, versus

**Rod**:
The glass line between the two sides of a comparison, with a round grip and the name of the setting on each side. It moves with the finger or the arrow keys. With reduced transparency it is a solid line.
_Avoid_: slider, wipe, splitter

**Marked side**:
The side of a comparison that takes the next setting that the reader presses. Its name and its button have the colour of the side.
_Avoid_: active side, focus

**Look**:
The scene with another setting at the same second, while the reader holds that setting. The release brings the first setting back, and nothing is chosen.
_Avoid_: preview, peek, hover

**Hand**:
What a click on a shape does in a lab: it breaks and repairs a server, or it chooses the test of that shape. A shape with no hand only shows its card.
_Avoid_: action, tool

**Outbox**:
The table in the database of a service that holds the messages to send. The service writes the row of the order and the message in one transaction, so both are saved or neither is.
_Avoid_: queue, mailbox, buffer

**Message relay**:
The part that takes the messages from the outbox, sends them to the broker and records each one as sent. When it crashes before the record, it sends the same message again. Another kind of relay records nothing: it remembers the last number that it sent and asks for greater ones.
_Avoid_: publisher, worker, forwarder

**Line**:
The mark of the relay in the outbox table: the relay looks only for rows below it. The line moves below a row when the broker has its message. It goes back to the top when the rows leave.
_Avoid_: cursor, pointer, offset

**Relay look**:
One query of the relay for the saved rows below its line. The relay takes the rows that this look finds. It does not see an open row. A light runs down from the line: it is bright on a saved row, dark on an open row, and one row long, with a soft end, when no row is below the line. The number on the plate flashes with it.
_Avoid_: scan, poll

**Relay wait**:
The time in which the relay takes nothing, because an older transaction is still open. It starts with a relay look and ends at the commit of the open row. The plate shows it with the pause sign, and the open row turns orange.
_Avoid_: pause, lock

**Skipped message**:
A message that is saved in the outbox but lies above the line, because its row commits late. No later look finds it. A lost message is different: a crash destroys it.
_Avoid_: lost message, dropped message

**Broker**:
The system that takes messages from one side and passes them to the other, here from the relay or the service to the warehouse.
_Avoid_: bus, queue

**Idempotent consumer**:
The receiver that does its work one time for each message. The warehouse keeps a list of the numbers that it has processed, and it puts a repeated message aside.
_Avoid_: deduplicator

**Delivery**:
One copy of a message on its way from the broker to the consumer. The broker sends a new copy when it gets no ack. A total counts each delivery that arrives.
_Avoid_: attempt, retry

**Kept message**:
A message that the broker holds after it sent a copy, until the ack lands.
_Avoid_: original, pending message

**Place of the ack**:
The sunk slot in front of the broker, below the kept message. It is empty until the ack lands in it.
_Avoid_: button, socket

**Ack**:
The confirmation that the consumer sends to the broker when a message is processed. It leaves after the commit, or after the consumer puts a repeated message aside. The check mark of the relay is different: it goes to the outbox row and says that the message was sent.
_Avoid_: receipt, reply

**Open write**:
A parcel or a number that the consumer has not committed yet. The commit saves it, and a crash takes it away.
_Avoid_: draft, pending write

**Duplicate parcel**:
Each saved parcel of an order after its first one.
_Avoid_: repeated parcel

**Missing parcel**:
A saved order with no parcel. The place of the parcel is empty and red, and shows the number. A skipped message is one cause. A number that is saved before its parcel is another.
_Avoid_: lost parcel

**Stray parcel**:
A parcel for an order that is not in the database. The service sent the message, and a crash took the order before its commit. The place of the row in the orders table is empty and red, and shows the number.
_Avoid_: orphan parcel, extra parcel

**Event**:
A change in a story that the reader can see and that has a name: a number of the strip changes, a message reaches the broker or is lost, a crash takes the open rows of an order, a number comes on the list, the consumer puts a repeated message aside, it sends an ack, a shape goes down or comes back, the relay starts to wait, or the second variant of the story starts. In a scene with calls the supplier goes silent or answers again, it gets slow or quick again, the limit refuses a call, all places of a service are taken, a breaker opens, lets a trial through, closes or starts a new wait time, or a request gets a real price, a timeout or a refusal, or waits too long. In a scene with a herd the list expires, gets old or is stored, a query leaves, a request starts to wait at the cache or gets the old list, all places are taken, an order goes in or waits too long, or the database restarts and works again. In a scene with a barrier the list leaves the cache or is stored, the pages ask, the guard chooses a request or sends one away, the barrier goes down or up, or a query or an order reaches the database. The data of the scene gives the events. Of two events nearer than 0.25 s only the stronger one stays. Each event has a picture: the scene a short time after it, before the next event.
_Avoid_: mark, keyframe, chapter, phase, stage

**Moment**:
A time in a story that has a name: an event, and the seconds after it, for example `lost-2+0.4`. The name stays the same when the times of the lesson change.
_Avoid_: timestamp, position, frame

**Lead**:
A line of "Watch for" that takes the story to its moment. It gets brighter while its moment is on.
_Avoid_: line, hint, jump, bookmark

**Named shape**:
The first mention of a shape in the paragraphs of a step. A press shows the hoop at that shape and does not move the time.
_Avoid_: link, keyword, term

**Chain**:
The sign of a link. Beside the title it sends the step or the lab, and above the tape the moment.
_Avoid_: share icon, share button

**Link to a moment**:
An address that opens a step or a lab in a pause at one moment, with its settings, its view and its comparison (ADR 0025).
_Avoid_: deep link, permalink, share link

**Visit**:
The time from the opening of a link to a moment until the reader changes the time, a setting or the view, closes the comparison, or plays on. Then the address in the bar goes back to the plain one.
_Avoid_: session, arrival

**Drawer**:
The row above the bottom bar in a scene with a story, with calls, with a herd or with a barrier. A pause or the end of the story opens it, and play closes it. It holds the counter, the name of the event, the link to the moment, the speed, the tape, and a button for the event before and after. The traffic of "Load balancing" has no story, so that lesson has no drawer.
_Avoid_: shelf, player, controls

**Tape**:
The strip of time in the drawer. It is the whole story of the scene, from its start at the left edge to its end at the right one. It has one part for each event, as wide as its time, and a line below while a shape is down, while the supplier is silent or while it is slow. The reader pulls its handle, presses a place on it, or moves it with two fingers on a trackpad.
_Avoid_: timeline, scrubber, slider, progress bar, row of tiles

**Handle**:
The upright bar on the tape at the present time. The parts behind it are dark and the parts before it are pale.
_Avoid_: needle, thumb, knob, playhead

**Sweep**:
A finger or a mouse that goes over the tape. The handle, the number and the name change with it at once, and the scene follows. The release leaves the story there.
_Avoid_: scrub, drag

**Roll**:
The motion of the time after the release of a thing of the scene. It slows down and ends on the picture of an event when one is near its natural end, or at an end of the story.
_Avoid_: fling, inertia, momentum

**Counter**:
The number of the event in the name above the tape and the number of all events of the story, for example 12/17.
_Avoid_: progress, position, index

**Cue**:
The hint that tells a new reader that a pause gives the time back. The drawer rises with it for four seconds after a red event of a running story, one time in a visit, until the reader has made a pause. Over a low text panel the cue stands in the hint line instead, and the pause button lights up.
_Avoid_: sign, message, nudge

**Pose**:
What a story shows at one time: the state and the age of each order, message, check mark, open or saved write, ack and break, and what the relay asks for. It holds no places and no colours.
_Avoid_: frame, snapshot

**Overloaded server**:
A server whose queue got full. It glows orange and stays so until less than half of the queue waits. A request that finds the queue full is rejected.
_Avoid_: hot server, broken server

**Still picture**:
The one moment that a scene with a story, or with rates and a `still`, shows when it opens paused. It has its own totals, broken shapes and one sentence that says what happened. Play starts the story from its beginning. With reduced motion each step and each choice opens this way. A step of the lesson or a choice in a pause does the same. When the reader moves the time, the still picture ends, and play goes on from the chosen time. A pause after the start of the scene shows no still picture: it holds the story where it is.
_Avoid_: poster, thumbnail, end state

**Frame ask**:
A change to the scene asks the frame loop for a frame. The loop draws while something moves: the traffic of a running scene, a glide, a turn, a rise or a break. A paused scene with no motion draws no frame.
_Avoid_: invalidate, dirty flag

**Sleep**:
The scene stops its frame loop and its timers: at full panel height (not in the card form, where the scene shows around the card), under a covering dialog, on a hidden page, three minutes after the last input, at most one minute after the window loses the focus, and one minute after an input in a window without the focus. An idle sleep of a running scene shows the sleep sign. The first input wakes it, and the traffic goes on from where it stopped. A sleeping scene stays asleep when the window loses or gets the focus. A page that shows again is as it was when it hid, or awake after an input while it was hidden. A press that lands outside the page, as a swipe on the gesture bar of a phone does, is not an input.
_Avoid_: standby, suspend

**Sleep sign**:
The mark of an idle sleep over a scene that runs, the same in every layout: a veil dims the shapes, the names of the shapes fade out, and a message with a moon and the wake words stands in the middle of the scene, above the scene and its legend and hint line. With a tap card open, the middle is the middle of the part of the scene that the card leaves free. The sign closes the hover card and the scene menu. The sign fades in and goes at the first input. A scene that stands in a pause or at an end shows no sign, and neither does a full panel or a covering dialog. The hint line keeps its normal words.
_Avoid_: banner, toast

**Opening**:
The page for a visitor with no saved place: one sentence, the scene with no panels, and the story of an order that gets lost. It stops after the crash, and the visitor pulls the time back. In a browser with no WebGL it has no story: it shows the lessons with their summaries.
_Avoid_: intro, splash, landing page, onboarding

**Last page**:
The end of the course. It comes after the last lab when the reader has opened each lesson. It has the form of the opening and plays the same crash with the solution.
_Avoid_: outro, summary

**Page of text**:
A lesson as plain HTML at an address of its own, for example `/circuit-breaker/`, with a picture of each step. `tools/site.mjs` makes it when the site goes out. It is no part of the course on the screen (ADR 0037).
_Avoid_: article, landing page, static version

**Way on**:
The links at the end of the last step and of a lab: the lab, the next lesson or the last page. The arrow and the arrow keys go the same way.
_Avoid_: call to action, next steps

**Push**:
A move of the text to the side, by a finger on the text or by two fingers on a trackpad. The text, the next page and the scene follow it, and the release turns the step or takes it back.
_Avoid_: swipe, carousel, pagination

**Next page**:
The text of the step on the way of the push. It stands beside the present text, complete, and becomes the text panel when it lands.
_Avoid_: slide, preview

**Passage**:
The scene between two steps while a push goes on. It has the old and the next shapes at the same time and places them by the share of the push.
_Avoid_: transition, crossfade

**Nod**:
The short move of the text to the side that shows the edge of the next page with the hint for the push. It comes one time in a visit, on a touch screen. With reduced motion it does not play.
_Avoid_: bounce, teaser

**Lesson sheet**:
The list of lessons on a touch screen: a sheet from the bottom with a tile for each step and each lab. A pull of the bottom bar brings it, and a pull down closes it. With a mouse the lesson menu stands in its place.
_Avoid_: drawer, bottom navigation

**Install link**:
The line in the foot of the lesson menu and of the lesson sheet that installs the course as an application. It shows only while the browser can do it. In the installed application "Share the course" stands in its place.
_Avoid_: install banner, install row, PWA prompt

**Silent change**:
The change of an installed course to a new version while it is out of sight. The page loads one time, and the reader comes back to the same second and the same line.
_Avoid_: auto update, refresh

**Update row**:
The row in the lesson menu and in the lesson sheet that says that a new version of the course waits. It does not scroll with the lessons. A press does the change at once.
_Avoid_: update banner, toast

**News card**:
The card that the version in the foot of the lesson list opens. It has one to three lines about the last version that a reader can notice.
_Avoid_: release notes, changelog popup

**Worker**:
The program that the browser keeps for an installed course. It answers from the snapshot before the network. The leaving worker removes the snapshots and itself.
_Avoid_: service worker cache, PWA

**Snapshot**:
All files of one version of the course on the device of a reader who installed it. It is complete, or it is not there.
_Avoid_: cache, offline copy

**Install card**:
The dialog with the steps of the installation in Safari, with the names of its own buttons.
_Avoid_: instructions popup, iOS banner

**Hint**:
A sentence or a motion that teaches one gesture at the moment when it helps. One hint comes at a time, and it is gone for good when the reader has made the gesture. The hint line, the cue, the nudge, the nod, the line about the look in a paused lab and the line beside a thing are hints. One hint teaches no gesture: it names the way to the install link, one time ever.
_Avoid_: tooltip, tutorial, coach mark

**Early page**:
The page before its scene is there. The bar, the text, the totals, the legend and the dock stand in their places, and they work. A message with a turning ring stands in the middle of the scene after half a second. The scene comes with the step, the pause and the lab values that the reader has at that moment. A press on the scene menu or on the hints waits for the scene.
_Avoid_: loading screen, skeleton

**Lost scene**:
A scene whose WebGL context the browser took away. The canvas and the names hide, and the step, the lab values, the angle and the zoom stay. The step text and the controls still work. When the context comes back, the scene goes on from where it stopped. When it does not, a message in the middle of the scene says what to do.
_Avoid_: crash, dead scene

**View reset**:
In the phone layout, a double tap on empty scene moves the camera back to the framing of a fresh load, in the chosen camera view. A mouse double click on empty scene does the same in every layout. A double tap on a shape acts as one tap. The scene and the step text do not change.
_Avoid_: camera reset, recentre, zoom reset

**Press and hold**:
In the phone layout, one finger or a pen held on the scene for 0.5 s with under 10 px of travel. It opens the scene menu under the finger while the finger is still down, as the hold of the right mouse button does on the desktop. A slide to an option and a lift runs it. A lift with no slide leaves the menu open for a tap. A shorter press is a tap. More travel is a turn. A second finger stops it.
_Avoid_: long press, long tap, hold gesture

**Vibration word**:
A short vibration with one meaning, for example "line" or "end". A gesture names its word, and one list says which words speak. It answers a finger and never the story.
_Avoid_: haptic, buzz, rumble

**Release line**:
The point of a push or of a pull of a panel where a still release starts to choose another place. The way back over it needs 8 px more.
_Avoid_: threshold, snap point

**Bar menu**:
The list under the `[☰]` button at the right end of the top bar. Its rows are the controls that have no room in the bar. A value row opens its options under it.
_Avoid_: settings tray, hamburger menu, more menu

**Scene menu**:
The wheel of options for the scene: large scene, totals strip, labels, view, replay and pause, and in the wide layout the label numbers in the segment. The right mouse button, the Q key, the pie button of the top bar or of the menu, and the press and hold open it.
_Avoid_: radial menu, pie menu, context menu

**Segment**:
In the wide layout, the outer piece of the scene menu beyond the "Labels" slice. It holds "Numbers", the switch of the label numbers. It shows only while the aim is on that slice or on the segment. With the labels hidden, a pick on it shows the labels with the numbers.
_Avoid_: submenu, second ring, outer slice

**Glass**:
The material of the pieces of the scene menu. It bends the scene at the rims, blurs it in the middle and takes light from the pointer. The pieces are born as one drop at the press and flow apart. The aimed piece is the only one with a colour, the colour of the lesson. `web/force.js` holds its strength.
_Avoid_: blur panel, frosted panel

**Labels**:
The boxes over the shapes in the scene: the name, and on a server its numbers and its rejected mark. The "Labels" option of the scene menu hides them and shows them again. The choice is saved as `sim:names`, and the code calls the switch "names". Hidden labels take no tap. A tap on a shape still opens its card.
_Avoid_: tags, name layer

**Hoop**:
The thin ring on the floor around one shape: the one whose tap card is open, or the one that a lead, a named shape or a link to a moment shows. It has the colour of the picked label (`--pick`). It is a circle around a compact shape, and a rounded frame around a long one or one that stands beside its own middle. It draws in over 0.25 s and then stays still. It shows with the labels shown and hidden. It fades out when its owner ends and moves to the next shape at the next one. With reduced motion it shows at once.
_Avoid_: halo, highlight, selection, pick mark, glow

**Raw colour**:
The scene colour that the film curve of the renderer draws as a given page colour. The film curve makes a bright scene colour paler, so a mark in the scene that must look like a page colour gets the raw colour of it. A colour too vivid for the curve gets the raw colour of its nearest darker shade. The hoop takes the raw colour of `--pick`, so it looks like the ring of the picked label.
_Avoid_: gain, tint, corrected colour

**Shield**:
The rule that keeps the bloom off the hoop. The hoop writes a value into the stencil of the frame where it draws, and the bloom adds its glow only where no value is. Under a hoop that fades, the bloom adds the share of the glow that shows through. The glow of a state ring beside the hoop then does not tint it.
_Avoid_: mask, bloom layer

**Label numbers**:
The live numbers in the label of a server. The "Numbers" option of the scene menu hides them and shows them again, in the wide layout only. They are saved with the totals strip as `sim:readout`, where the value `labels` means the label numbers. While the labels are hidden, the option shows the labels with the numbers.
_Avoid_: label stats

**Fit button**:
The "Fit" button. It shows while a zoom or a move by the reader holds the camera off the fit, which is the distance and the centre of the last framing. It shows when the pinch, the wheel step or the drag that moves the scene ends, and never during a glide of the camera. A tap or a click fits the scene again and keeps the heading. When the view is on the fit but turned by more than 25°, the same button is "Start view", with the house icon, and it gives the view reset. Each new framing hides it. A choice in a lab with a story is no framing, so the zoom and the button stay. In the wide layout it stands above the legend. In the phone layout it stands at the right edge of the scene, above the legend row, and it hides while a tap card stands at the bottom of the scene.
_Avoid_: recenter, reset zoom, zoom out button

**Glide**:
The move of a shape to a new place when the scene changes around it: a server-count change, a step change, a view switch or a spacing change. A glide lasts 0.8 s. On a view switch it takes the time and the curve of the camera, so the labels stay in the scene. On a server-count change the camera takes the same 0.8 s, so a new label comes up inside the scene. The wires of the shape, its queue, the requests on its wires, its rings and its badges move with it in every frame. In a step change of a ladder, the shapes and the camera both take 1.2 s. When a camera refit of 1.2 s or less starts during a glide, the glide takes the time and the curve of that refit. A new wire fades in while its shapes rise. A removed wire stays in its place and fades out in 0.6 s. The requests on it turn red, fade out and count as failed at once, like the queue of a removed server.
_Avoid_: slide, tween, jump

**Contact print**:
The soft dark shade on the floor under each model in the light theme. It shows where the model stands, also on a phone that has no cast shadows and with simpler graphics. A dark core follows the footprint of the model, and a soft edge fades out around it. Its colour belongs to the ground of the lesson. The dark theme has no contact prints.
_Avoid_: drop shadow, ambient occlusion, decal

**Lesson colour**:
The colour that belongs to one lesson, in a light and a dark form. It is in the ground of the scene, the panels, the buttons and the small headings (ADR 0031). It is never the colour of a state. The name of the lesson always stands with it.
_Avoid_: brand colour, theme, level

**Emblem**:
The small drawing of one lesson on a tile in its lesson colour. It stands before the name of the lesson in the top bar, in the lists and in the link to the next lesson.
_Avoid_: sign, logo, badge

**Ground**:
What lies under and behind the shapes: the floor, the background, the grid of the light theme, the pool of light of the dark theme and the colour of the contact prints. It has the lesson colour and no drawing.
_Avoid_: stage, backdrop, floor motif

**Haze**:
In the light theme, the fade of the floor and the grid to the page colour. It starts at the bottom of the framed area and ends at the top of the scene, so the scene meets the page with no line. It keeps its place on the page. It glides with the same time and curve as the camera. A window resize puts it on the new frame at once, in the frame of the resize.
_Avoid_: fog, gradient, vignette

**Store**:
A shape that keeps what it gets: a database or a consumer. A scene with a store stands in two rows, with the stores at the back.
_Avoid_: sink, storage node

**Furniture**:
The parts that a shape has only in some steps: the tables of a database, the shelf of a service, the plate of a relay, the list board and the ledge of a consumer. The plate shows the last number that the relay sent. The lesson data names them.
_Avoid_: attachments, props

**Port**:
A place inside the foot of a shape where a wire can end.
_Avoid_: socket, anchor

**Tray**:
The frame that carries both rows of an order from the service to the database. One tray means one transaction.
_Avoid_: platform, carrier

**Clamp**:
The frame that closes over the things that one commit saves and opens about a second later. It closes over the rows of an order in the database, and over a parcel, a number or both in the warehouse. A number that is saved before its parcel has a clamp of its own. One clamp means one transaction.
_Avoid_: bracket, selection

**Sharp band**:
The part of the scene that the tilt-shift blur leaves sharp. Its middle is at 52% of the height of the visible scene. In the phone layout the canvas can go on behind the text panel, and the visible scene ends at the panel. The band glides with the same time and curve as the camera. With simpler graphics there is no blur, so the whole scene is sharp.
_Avoid_: focus, depth of field, blur band

**Simpler graphics**:
The look of the scene with no cast shadows, no bloom and no tilt-shift blur. While nobody touches the scene, a fast screen also gets fewer frames. The shapes, the signs, the times and the framing stay. The reader turns it on with a switch beside the themes. It is off at first and saved as `sim:graphics` (ADR 0034). It has nothing to do with the "Simplified model" chip.
_Avoid_: battery saver, low-power mode, lite mode, performance mode, lighter graphics

**Pulse**:
The short lift of a light on a model when traffic hits it, for example the ring of the load balancer, and its fall back to rest. In the light theme the ring lift eases in, and under heavy traffic the ring holds a calm lit level.
_Avoid_: flash, blink

**Reveal**:
The one wipe from the top to the bottom that shows the step title and text when a step or a lab opens, and after a change of the language. A choice in a lab has no reveal: the title and the scroll place stay, and only the lines of the choice fade in.
_Avoid_: word animation, fade-in

**Nudge**:
In the phone layout, the hint with one short motion of the text panel that shows that the reader can pull it. The panel lifts 16 px and comes back. The grip bar widens and takes the colour of the lesson two times. The arrow of the "Read" button rises two times. The three parts start together and play as one gesture. It plays while the panel is at peek, one time in a visit, until the reader has moved the panel once. With reduced motion it does not play. A press, a panel move, a layout change or an overlay during the play ends it with a short return to rest.
_Avoid_: hint animation, teaser, bounce

**Phone layout**:
The layout with the scene at the top and the step text in a panel at the bottom. It is for each touch screen and for a window with a mouse narrower than 1040 px, upright or not. A window with a mouse that is 480 px high or lower gets the low layout. Every other window gets the wide layout: the text column at the left, the scene beside it. With a mouse the phone layout keeps the mouse behaviour and the mouse words. From 700 px, and in a landscape window with a mouse, the panel is a card of 684 px in the middle with the scene at its sides.
_Avoid_: compact layout, mobile layout, narrow layout

**Low layout**:
The page of a window with a mouse that is 480 px high or lower, for example at 200% or 400% zoom. The top bar, the scene, the totals, the text, the model note, the legend and the dock stand one under the other, and the whole page scrolls. In a lab the dock stands under the totals. A mouse wheel over the scene scrolls the page and does not zoom.
_Avoid_: zoom layout, plain page

**Turn message**:
The message that covers the page while a phone is in landscape. It asks the reader to turn the phone upright. It has an icon, a title and one sentence, and no buttons. Escape does not close it. Under it the page keeps its state and the scene stops. A resize under it does not refit the camera. At the return the camera keeps a zoom of the reader: the same distance at the size from before the turn, the same ratio to the fit at a new size. When the phone is upright again, the card goes first. The plain cover stays until the page under it is settled and drawn, and then it fades out.
_Avoid_: rotate overlay, orientation lock, landscape warning

**Touch words**:
The UI text for a finger. It names taps, drags and buttons instead of keys and mouse buttons. It shows on a coarse pointer: in the hints, the gesture card, the lab text, the wheel hub and the titles.
_Avoid_: mobile copy, touch strings

**Part**:
A body paragraph or the takeaway of a step. A quote supports one part or more. Each part carries the markers of its quotes, so a quote that supports two parts or more shows the same number in each.
_Avoid_: block, section

**Takeaway**:
The "Key point" box of a step. It comes first in the step text. At peek it shows with no heading.
_Avoid_: summary, point

**Reading order**:
The steps in order; in a step the takeaway, then the leads, then the body paragraphs; in a part the data order of the proof items. A proof item with a list of parts has its place at the first of its parts in reading order. The reference numbers follow it.
_Avoid_: visual order, DOM order

**Reference number**:
The number of a quote: the source number, a dot and the quote counter of that source (2.1). It is computed from the lesson and changes when the lesson changes.
_Avoid_: footnote number, citation id

**Marker**:
A button after the last word of a part with one reference number or one range (4.2–4.4). A part has one marker for each number or range. A press opens the sources view at its first row.
_Avoid_: chip, badge, footnote link

**Sign**:
The drawn mark of a thing in the scene: the health check ring, the error badge, the rejected badge, the = badge (amber on a repeated thing, red on a second parcel), a row, an envelope, the box of a row. One table holds the layers of each sign. A sprite in the scene and the icon in the legend draw the same layers. A row, an envelope and a box are 3D in the scene, and their icons copy their form and colours. The `--*-sign` theme variables hold the colours that the scene really shows, after light, shade and glow.
_Avoid_: symbol, pictogram

**Sources view**:
The dialog with the claims and quotes of one step, in reading order, each with its reference number.
_Avoid_: proof dialog, citations panel

**End list**:
The numbered "Sources" list at the end of the last step, in the order of the source numbers.
_Avoid_: bibliography

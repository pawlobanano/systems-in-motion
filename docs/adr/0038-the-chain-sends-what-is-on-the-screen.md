# The chain sends what is on the screen

A reader has two wishes: "look at this" and "look at this course". The window of the installed application has no address bar, so the page must serve both. A share is a rare act, so nothing on the page may ask for it. Each control stands where its wish comes, and none of them adds an icon to a lesson.

| Control | What goes out |
|---|---|
| The chain beside the title of a step | The plain address of the step, for example `#/guard/3`. |
| The chain beside the title of a lab | The lab with its present settings, and with the second one of a comparison, for example `#/guard/lab?test=guard&guard=twice`. |
| The chain above the tape, in a pause | The moment, as in [ADR 0025](0025-a-link-opens-a-moment.md). |
| "Share the course" in the foot of the lesson list and on the last page | The bare address of the course. A new reader then meets the opening. |

The rules:

- The chain is one sign with one meaning ([ADR 0017](0017-ui-and-ux-design-rules.md)). A touch device with a share sheet opens that sheet. All others copy the address and show a check mark for 2 seconds. A sheet that the reader closes says nothing. When the browser refuses to copy, the address stands selected in a field.
- The settings of a lab are read at the press and not when the text is drawn.
- **The names of the step and of the lesson go into the text of the share.** The part of an address after `#` never reaches a server, so the preview in a chat always shows the course. Many chats also drop the title of a share.
- On a phone the chain beside the title goes away while the drawer is open, and the chain above the tape takes its turn. So a phone shows one chain at a time. "Load balancing" has no drawer, and its chain stays.
- **The text of a step has its copy button under the last paragraph,** before the links to go on and before the sources. It is a quiet row with words. It must stay: a touch screen does not let the reader select the text.
- "Share the course" stands in the place of the install link ([ADR 0035](0035-the-lesson-list-offers-the-installation.md)), only in the window of the application. In a tab the address bar does this job, and the place belongs to the installation. The page tests the display mode and not the absence of the install link: Chrome gives its offer late and takes it back after a refusal, so the place would change under the finger.

## Considered options

- A second icon beside a copy icon: rejected. The two look alike, their touch zones of 44 px overlap, and with zones apart up to 9 of 25 titles get one more line on a phone.
- A row in the menu `[☰]`: rejected. The menu serves the scene and the settings, and from 640 px there is none.
- An icon in the top bar: rejected. It stands there in each minute of a lesson for an act that comes one time in a course.
- An icon with three dots or with an arrow out of a box: rejected. The first is a second sign for the same act, and the second looks like the install icon.
- A control for a whole lesson: rejected. Its first step is the lesson.
- A hint, a dot or a message that points to the chain: rejected. The page does not ask to be shared.
- The two links "Share the course · only this step" in the foot of the list: rejected. The wish to send a step comes while the reader looks at it, and the foot is two presses away.

## Consequences

- A reader who wants to recommend the course can press the chain, and the friend then lands in a step and not in the opening.
- In "Load balancing" a server that the reader broke or slowed down does not go out: the address holds only the controls of the bar.
- The copy of the text is harder to find than an icon beside the title.

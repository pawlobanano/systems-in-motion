# Label numbers sit in a segment beyond the labels slice

The numbers show only on visible labels, so in the wide layout "Numbers" is a segment outside "Labels", not a seventh slice. The segment shows only while the aim is on "Labels" or on the segment. The ring has the same six slices as the phone.

Each of the two is a switch with one meaning and its own dot: "Labels" switches the labels, "Numbers" switches the numbers. With the labels hidden, a pick on "Numbers" shows the labels with the numbers.

In the hold mode, a point beyond the ring edge at the angle of "Labels" picks the segment at any distance, as a point beyond the ring picks its slice at every other angle. In the click mode the segment ends 8 drawing units (9 px at the size of the wide layout) past its rim.

## Considered options

- "Labels" as one tile with three states (off, labels, labels with numbers): rejected. One tile with one meaning reads faster, and its dot tells the whole state.
- A segment that is always drawn: rejected. It makes the wheel look uneven and adds a second ring to read at every opening.

## Consequences

- A long fast flick toward "Labels" in the hold mode ends on "Numbers". Before the release the segment shows under the pointer for a moment at most: faint while it fades in, or in full with reduced motion.
- The wheel box for its place in the window holds the segment, so the centre stays farther from a right or a bottom edge than on the phone.
- The demo wheel of the gesture card has no segment: the card has no room for it at the size of the phone wheel.

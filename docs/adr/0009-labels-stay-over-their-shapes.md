# Labels stay over their shapes

Each label stands over its shape in every view and at every heading. No rule moves a label aside, into a column or into a row. In a turned scene two labels can overlap, and we accept that.

The reader who wants a clean scene uses the "Labels" option of the scene menu, in every layout. It hides only the labels: the legend and the hint line stay. The choice is saved as `sim:names` (`shown` or `hidden`) and sets `data-names` on the root element.

The name of the broker is the one exception in height and side. It stands over the end of the right wall of the channel, in every view. A name over the middle covers the envelopes, because they go through the channel and out at that end.

The name of the warehouse rides on its list board, and the name of the relay on its plate. The name rises and sinks with the board or the plate, and the camera frames its final height (`top` of the model).

On a desktop a name that a zoom or a turn takes under the totals strip or under the bar fades at the edge of it. It does not move.

One form in every case comes before zero overlaps. Labels on both sides and in different places from case to case look like disorder.

## Considered options

- A rule that moves a label aside when two labels collide: rejected, because the labels leave one line. In a 6 s touch turn two labels also overlapped by 25% or more in 99 of 380 frames. A label box took a tap from the shape under it.
- Fewer labels and marks to collide: rejected. In 60 of 480 cases the scene lost 1 to 3 names, and in 59 cases rows of health check marks. They are the content of the lesson.
- Labels in one line (one column, beside each server, or a row above the column): rejected. A name then stands away from its shape, and the switch already gives a clean scene.

## Consequences

- In a turned scene a label can cover the health check marks or another label. An example is "klienci" over "load balancer" at the minimum tilt on a 360 px screen. A zoom and then a turn can cut a label at the edge of the scene.
- The framing spreads the servers until their labels stand 4 px apart, or until a limit of the wide layout ends the search (ADR 0014). It moves the servers, not the labels.
- Hidden labels take no tap: `labelAt()` in `web/diorama.js` returns null. A tap on a shape still opens its card.
- Each name holds a button for the keyboard, and the button is transparent until it has the focus. Without this Safari on the iPhone gives no click to a tap that is down while a name with its button comes into view, and the button under the finger does nothing.

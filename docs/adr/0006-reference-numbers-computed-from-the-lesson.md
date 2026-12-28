# Reference numbers are computed from the lesson

Each proof item names the parts of the step text that its quote supports (`part`: a `body` paragraph index, `"takeaway"`, or a list of them such as `["takeaway", 1]`). `web/refs.js` computes all numbers from this data at render. The lesson stores no number, so a content change gives new numbers with no manual work.

The rules:

- Reading order: the steps in order; in a step the takeaway, then the body paragraphs; in a part the data order of the proof items. A proof item with a list of parts has its place at the first of these parts in reading order. The order in the list does not matter.
- A source gets its number, 1..n, at its first citation in the reading order. A source with no citation comes after the cited ones, in data order.
- A quote gets "source.quote" (2.1, 2.2). The counter of a source runs through the whole lesson. The same quote from the same source keeps one number.
- Each part with quotes ends with one marker for each number, in ascending order. A quote that supports two parts or more shows the same number in each part. Three or more numbers in a row from one source in one part make one marker with a range ("4.2–4.4").
- The sources view of a step shows each proof item once, in reading order. A step cites each quote once.
- A marker opens the sources view of the step at its first row and marks its rows.
- The end list "Sources" is numbered in the order of the source numbers.

## Considered options

- Numbers written in the lesson data: rejected. Each content change needs manual renumbering.
- Numbered notes in the text with an A to Z end list: rejected. The numbers of the list then have no order, and a reader has to search it.
- One marker per part with all its numbers ("4.2–4.4, 5.1"): rejected. A press on it opened the view at 4.2, and a reader who wanted 5.1 had to scroll.
- One proof item for each part that a quote supports: rejected. The sources view showed the same quote two times.

## Consequences

- A number is not a stable address. Do not put a number in a link or in notes.
- The DOM order in `caption()` (`web/caption.js`) is the reading order in every layout: "Key point" comes first, and `.point` has no CSS `order`.
- On the phone each touch zone is 44 px high. A lone marker's zone extends to the left over the last word. In a group, the zones of two markers side by side meet at the middle of the gap. The first marker's zone extends to the left, and the last marker's zone extends to the right. The paragraph clips that zone (`overflow-x: clip`), so the text cannot scroll sideways. At the end of a full line it is narrower than 44 px (37 px at 360 px).
- A 44 px zone reaches about 10 px into the lines above and below. If a later lesson has a one-line paragraph after a cited part, two zones can overlap, and the later marker gets the tap.
- `web/refs.js` imports nothing, so Node tests it (`node --test "test/*.test.mjs"`).

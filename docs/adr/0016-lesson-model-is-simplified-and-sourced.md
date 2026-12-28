# A lesson model is simplified, and the sources decide the subject

A lesson shows one production pattern as a live model. The load balancing lesson has clients, a load balancer and servers, with the traffic between them. `MODEL` in `web/traffic.js` holds the numbers of its model. A server serves 3 requests per second (a slow server in the lab serves 1), at most 7 wait in its queue, and each server gets a health check every 1.2 s. These numbers only illustrate the effect. They are not real settings, because real systems act differently with different settings.

The rules:

- No number goes into the course without a source, and a model number has no source. So each model number shows with the note "Simplified model": the chip, the model note (`web/note.js`) and the tap card and hover card of a server.
- The notes file of the lesson holds the model note of each step. Each fact of a note has a kind: the model, a sign in the scene, a real system or a risk. So the reader does not take a simplification for a fact about real systems. The note says that the numbers or the times only illustrate the effect. It links to the documentation of the real settings or the real designs that the model leaves out.
- A model value never stands as a real value. The note names the real value where it differs: the AWS default interval of a health check is 30 seconds.
- The model leaves out parts of real systems, and the note names the ones that matter. The model has one checker, and real systems can have more. In the lab a removed server loses its queue at once. The lab note says that a real AWS Application Load Balancer waits up to 300 seconds by default.
- The last line of each note gives the month of `checked`, the date of the lesson, for example "Facts about real systems: as of December 2026". Defaults of products change, and the course stands for years. `checked` is the date of the quotes, so the line does not say that each fact of the note was checked on that day.
- A question about the subject is decided from the sources, with the reasons: what is right for the pattern, or how the model must act. Taste cannot decide it. The lesson text makes only claims that a source proves. Each claim of the lesson text has the reference number of the quote that proves it (ADR 0006).

## Considered options

- Candidates side by side for a subject question, to choose from: rejected. A preference does not show what is right for a pattern. Candidates are for the look, and for the subject only when the sources give no answer.

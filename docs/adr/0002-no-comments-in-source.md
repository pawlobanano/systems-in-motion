# No comments in the source code

The code must explain itself. A software engineer who reads a function or a larger feature must quickly see its intent and its logic. So the source code has no comments: clear names, small modules with one job each, plain control flow and `GLOSSARY.md` carry the meaning. The aim is code that is simple to read and understand, but not simplistic, as in Go, where code reads with little mental effort. The only exceptions are `//go:embed` and the licence files in `web/libs`.

## Consequences

- Some code looks odd but is deliberate: a workaround, an ordering constraint or a browser quirk. Its reasons are in these ADRs. Read the ADR of the subject before you simplify such code.
- A decision that a future reader must know goes in an ADR, not in a comment.

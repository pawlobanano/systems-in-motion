# Decisions

Each file holds one decision that the code alone does not explain: the reason, the options that were rejected, and what follows from it. The code and the tests show what the page does. A record shows why.

- Read the record of a subject before you change code that looks strange. `grep -l <file or word> docs/adr/*.md` finds it.
- Change a record in the same commit as the code that it describes. It tells the present state.
- When a new decision takes the place of a record, the old file stays. Its first line under the title is then `Status: replaced by ADR NNNN`. A record with no such line is in force.
- A new record has the next number, a title that says the decision, and the sections "Considered options" and "Consequences" when they have something to say.

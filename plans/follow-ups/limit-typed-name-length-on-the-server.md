# Limit typed name length on the server

- **Severity:** Low. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-11-30, from `ben/agenda-vote-tally`, review round 1.
- **Location:** `src/model/parse-parts.ts:36`, `src/model/parse-agenda.ts`.
- **Reason:** The seat name check is older than the agenda tally, so one fix should cover both kinds of name.

- **Background:** A seat name and a typed agenda outcome name, such as a law, reach the server as text in a tap. The screen limits a typed outcome name to 60 characters.
- **Problem:** The server parsers set no length limit on either name.
- **Impact if no action:** One device can make the stored room grow with very long names.
- **Root question:** How does the server keep each typed name to a sensible length?
- **Options:**
  - **A.** Reject a seat name or an outcome name over a fixed length in the parsers, with a test. Effort: Small.
- **Left out:** Truncating long names, because the table then sees a name that nobody typed. Only one other approach is real.
- **Wider fix:** A, one shared limit for every typed name.
- **Previous examples:** None found.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the problem is outside the scope of the agenda tally.

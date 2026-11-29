# Elect a player who left the game

- **Severity:** Low. **Effort:** Medium. **Confidence:** High. **Harder later:** No.
- **Kind:** Needs decision.
- **Added:** 2026-11-30, from `ben/agenda-vote-tally`, review finding 2.
- **Location:** `src/model/fold-agenda.ts:108`, `src/model/fold-ballots.ts:43`, `src/ui/screens/ResolveOptions.tsx:37`, `src/ui/screens/BallotEdit.tsx:42`, `docs/product/rounds.md:217`.
- **Reason:** The docs and a build design call disagree, and no user decision covers the case.

- **Terms:**
  - **Elect Player:** an agenda kind whose outcomes are the players of the game.
  - **Ballot edit:** the admin tap `ballotSet`, which changes a ballot after its vote.
- **Background:** A player can leave the game after ballots gave them votes on an Elect Player agenda. Those ballots stay in the count, so that player can lead it.
- **Problem:** Resolve accepts and lists the player who left. The ballot edit refuses the same player with no message. `docs/product/rounds.md` and the approved mockup say a player who left is no longer an outcome.
- **Impact if no action:** In this rare case, an admin edit fails with no message, and the docs state a rule that the app does not follow.
- **Root question:** After a player leaves, may the table still elect them with the ballots that already name them?
- **Options:**
  - **A.** Keep the code, and change the docs and the mockup to match. Effort: Small.
  - **B.** Follow the docs: Resolve refuses a player who left, and the suggestion skips them. Effort: Medium.
  - **C.** One model helper gives the outcome players of a vote: the seated players, and each player who left with votes in it. Resolve, the ballot edit, and both lists use it. Change the docs and the mockup to match. Effort: Medium.
- **Left out:** None.
- **Wider fix:** C.
- **Previous examples:** `plans/seat-reordering.md` added one model helper for seat moves.
- **Recommendation:** C. One rule serves every check and both lists.
- **Action:** ask the user, because the docs and a build design call disagree, and no user decision covers the case.

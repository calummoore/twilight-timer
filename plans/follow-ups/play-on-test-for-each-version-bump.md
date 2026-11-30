# Play-on test for each version bump

- **Severity:** Medium. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Fix after merge.
- **Added:** 2026-11-30, from `ben/agenda-vote-tally`, review finding 1.
- **Location:** `CLAUDE.md`, section "Stored shapes and versions".
- **Reason:** The rule serves every later version bump, and the branch that found it already has its own play-on tests.

- **Terms:**
  - **Fixture:** a stored game of an older version under `src/model/fixtures/`, captured from the build before a version bump.
- **Background:** Each version bump of the stored game commits a fixture of the old shape and a test that loads it. A deploy upgrades a game that a table is still playing, so the new build must also play on from that game.
- **Problem:** The rule asks only for a test that loads the fixture. The agenda tally branch found two rules, a missing outcome kind in the vote and new ballots in an older game, that no test caught until it added a play-on test.
- **Impact if no action:** A later version bump can stop a table from finishing a round that an older build started, and no test fails.
- **Root question:** How does each version bump prove that the newest build can play on from a game of the old shape?
- **Options:**
  - **A.** Extend the rule in `CLAUDE.md`: the fixture test of each version bump also plays the fixture on to the end of its round with the taps of the new build. Effort: Small.
  - **B.** Add a harness that plays every stored fixture on to the end of its round. Effort: Medium.
- **Left out:** Change nothing, because the class came back in this branch.
- **Wider fix:** B, a test for the class. It needs the user's approval.
- **Previous examples:** `windowEndsTurn` play-on tests in `src/model/strategic-action.test.ts`. The version 7 play-on test in `src/model/fixtures.test.ts`.
- **Recommendation:** A. One sentence in the rule covers every later bump.
- **Action:** fix after merge, apply A, because it changes a repository rule outside the diff.

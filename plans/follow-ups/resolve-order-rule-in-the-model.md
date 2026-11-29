# Resolve order rule lives in the screen

- **Severity:** Low. **Effort:** Small. **Confidence:** High. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2026-11-30, from `ben/agenda-vote-tally`, review round 2.
- **Location:** `src/ui/screens/VoteRow.tsx:41`.
- **Reason:** The second review found it outside the fix commit that it checked.

- **Background:** On an admin device, each voter row of the agenda screen shows Votes next, Votes last, and Skip. The model rejects these taps in Resolve.
- **Problem:** `VoteRow.tsx` checks `view.stage !== 'resolving'` itself to hide the controls. `CLAUDE.md` says rules that the server and the screens share live in `src/model/`.
- **Impact if no action:** A later change of the rule in the model can leave the screen out of step.
- **Root question:** Where does the screen learn which order taps the agenda takes now?
- **Options:**
  - **A.** Give each voter row of the agenda view the order taps that it takes, and let `VoteRow.tsx` read them. Effort: Small.
- **Left out:** A test of the screen, because the repository allows tests of `src/model/` only. Only one approach is real.
- **Wider fix:** A.
- **Previous examples:** `plans/seat-reordering.md` put the seat move rule in one model helper that the screens share.
- **Recommendation:** A.
- **Action:** fix after merge, apply A, because the problem is outside the scope of the fix commit.

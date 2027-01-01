# An hour-long clock overflows its card

- **Severity:** Low. **Likelihood:** Rare. **Effort:** Small. **Confidence:** Medium. **Harder later:** No.
- **Kind:** Outside the scope.
- **Added:** 2027-01-01, from the branch `battle-timer`.
- **Location:** `src/styles/mockup/action.css`, `.bigclock`, and the same rule in `docs/mockups/index.html`.
- **Reason:** The turn clock had this problem before battles, so the fix does not belong to the battle timer.

- **Background:** The action screen shows one large clock in a card, with the turn order beside it in a column of 428 px. The clock counts the turn, or the battle while one runs. Above 900 px of window width, its text has a fixed size of 186 px. At 900 px and below, the size follows the width.
- **Problem:** From one hour on, the clock shows hours too, such as 1:15:00. In a window about 901 to 1100 px wide, this text is wider than the card. A review on 2027-01-01 found it in the browser.
- **Impact if no action:** The edges of the clock are cut off in a turn or a battle of an hour or more, on a window of that width, such as an iPad on its side at 1024 px.
- **Root question:** How does the large clock stay whole at each width and each length of time?
- **Options:**
  - **A.** Let the clock size follow the window width up to about 1200 px, with a `clamp` as the narrow layout has. A short time is then smaller at these widths too. Effort: Small.
  - **B.** Give a clock of an hour or more its own class with a smaller size. Short times keep their size. Effort: Small.
- **Left out:** Hours and minutes with no seconds, because a clock that does not move each second looks stopped.
- **Wider fix:** None. Only this clock has a fixed size this large.
- **Previous examples:** None found.
- **Recommendation:** B. Almost every turn is shorter than an hour, and its clock stays as large as it is now.
- **Action:** fix after merge, apply B, because the problem is rare and does not get harder to fix.
